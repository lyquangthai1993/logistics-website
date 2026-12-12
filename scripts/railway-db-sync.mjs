#!/usr/bin/env node
/**
 * scripts/railway-db-sync.mjs
 *
 * Tiện ích sao lưu & đồng bộ cơ sở dữ liệu từ Production về Dev trên Railway Cloud.
 *
 * Cách sử dụng:
 *   node scripts/railway-db-sync.mjs               # Đồng bộ toàn diện (Backup Dev -> Dump Prod -> Restore Dev -> Verify)
 *   node scripts/railway-db-sync.mjs --dump-only   # Chỉ xuất dump Prod ra thư mục backups/
 *   node scripts/railway-db-sync.mjs --skip-backup # Bỏ qua bước backup Dev để đồng bộ siêu tốc
 *   node scripts/railway-db-sync.mjs --tables=order,trip  # Chỉ đồng bộ các bảng được chọn
 *
 * Npm scripts:
 *   npm run db:sync:prod-to-dev
 *   npm run db:dump:prod
 *
 * Tuân thủ RULE-ANTI-HANG-EXEC-01 & AGENTS.md.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import https from "node:https";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const require = createRequire(import.meta.url);

// Hard timeout 120s phòng chống treo (RULE-ANTI-HANG-EXEC-01)
const hardTimeout = setTimeout(() => {
  console.error(
    "\n🚨 [TIMEOUT] railway-db-sync.mjs vượt quá giới hạn 120s. Tự động thoát.",
  );
  process.exit(1);
}, 120000);
hardTimeout.unref();

// Load pg module từ root hoặc tools/telegram-task-runner
let pgModule;
try {
  pgModule = require("pg");
} catch {
  const pgToolsPath = path.resolve(
    rootDir,
    "tools/telegram-task-runner/node_modules/pg",
  );
  pgModule = require(pgToolsPath);
}
const Client = pgModule.Client;
// Giữ nguyên chuỗi TIMESTAMP WITHOUT TIME ZONE (1114) và DATE (1082) nguyên bản từ DB,
// tránh bị pg chuyển đổi sang múi giờ local (UTC+7) rồi .toISOString() làm lệch +7 tiếng mỗi lần sync.
if (pgModule.types && typeof pgModule.types.setTypeParser === "function") {
  pgModule.types.setTypeParser(1114, (val) => val);
  pgModule.types.setTypeParser(1082, (val) => val);
}

// Tự động nạp backend/.env nếu có (không phụ thuộc dotenv bên ngoài)
try {
  const envPath = path.resolve(rootDir, "backend/.env");
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, "utf-8");
    const lines = content.split(/\r?\n/);
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (
        !process.env.PROD_DATABASE_URL &&
        trimmed.includes("DATABASE PRODUCTION - RAILWAY")
      ) {
        const nextLine = lines[i + 1]?.trim() || "";
        const m = nextLine.match(/^(?:#\s*)?DATABASE_URL\s*=\s*(.+)$/);
        if (m) {
          process.env.PROD_DATABASE_URL = m[1]
            .trim()
            .replace(/^["']|["']$/g, "");
        }
      }
      if (
        !process.env.DEV_DATABASE_URL &&
        trimmed.includes("DATABASE DEV - RAILWAY")
      ) {
        const nextLine = lines[i + 1]?.trim() || "";
        const m = nextLine.match(/^(?:#\s*)?DATABASE_URL\s*=\s*(.+)$/);
        if (m) {
          process.env.DEV_DATABASE_URL = m[1]
            .trim()
            .replace(/^["']|["']$/g, "");
        }
      }
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0) {
        const key = trimmed.slice(0, eqIdx).trim();
        const val = trimmed
          .slice(eqIdx + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
        if (!process.env[key]) {
          process.env[key] = val;
        }
      }
    }
  }
} catch {
  // ignore
}

// Phân tích tham số dòng lệnh CLI
const cliArgs = process.argv.slice(2);
const isHelp = cliArgs.includes("--help") || cliArgs.includes("-h");
const isDumpOnly = cliArgs.includes("--dump-only");
const isSkipBackup = cliArgs.includes("--skip-backup");
const tablesArg = cliArgs.find((a) => a.startsWith("--tables="));
const prodUrlArg = cliArgs
  .find((a) => a.startsWith("--prod-url="))
  ?.replace("--prod-url=", "");
const devUrlArg = cliArgs
  .find((a) => a.startsWith("--dev-url="))
  ?.replace("--dev-url=", "");

if (isHelp) {
  console.log(`
Tiện ích đồng bộ Database Production về Dev (Zero-Lock Snapshot)
================================================================
Cú pháp:
  node scripts/railway-db-sync.mjs [tùy chọn]

Các tùy chọn:
  --dump-only       Chỉ trích xuất dump Prod và lưu vào backups/, không ghi đè Dev
  --skip-backup     Bỏ qua bước sao lưu Dev trước khi ghi đè (tăng tốc độ)
  --tables=a,b      Chỉ áp dụng cho danh sách bảng chỉ định (phân cách bằng dấu phẩy)
  --prod-url=<url>  Chỉ định trực tiếp Postgres Connection URL của Production
  --dev-url=<url>   Chỉ định trực tiếp Postgres Connection URL của Dev
  --help, -h        Hiển thị hướng dẫn sử dụng

Cơ chế Non-Locking:
  - Khởi tạo transaction REPEATABLE READ READ ONLY trên Production.
  - Sử dụng ACCESS SHARE lock (cho phép đọc/ghi đồng thời trên Prod, 0% lock contention).
  - Khóa bảo vệ lock_timeout = 4s & statement_timeout = 60s ngăn ngừa kẹt hàng đợi.

Lệnh tắt Npm:
  npm run db:sync:prod-to-dev
  npm run db:dump:prod
`);
  process.exit(0);
}

// Cấu hình Database Endpoints (Đọc từ ENV hoặc tham số CLI, tuyệt đối không hardcode credentials)
const PROD_DB_URL = prodUrlArg || process.env.PROD_DATABASE_URL;
const DEV_DB_URL =
  devUrlArg || process.env.DEV_DATABASE_URL || process.env.DATABASE_URL;

if (!PROD_DB_URL || (!isDumpOnly && !DEV_DB_URL)) {
  console.error(
    "🚨 [ERROR] Vui lòng cấu hình PROD_DATABASE_URL và DEV_DATABASE_URL trong environment variables, backend/.env hoặc truyền --prod-url= và --dev-url=",
  );
  process.exit(1);
}

const DEV_HEALTH_URL =
  process.env.DEV_HEALTH_URL ||
  "https://backend-tms-core-dev.up.railway.app/api/v1/health";

// Toàn bộ 26 bảng theo thứ tự quan hệ khóa ngoại (Forward Order)
const ALL_TABLES = [
  "role",
  "status",
  "file",
  // Hub sync includes the available_report flag added by migration 1796534497893.
  "hub",
  "hub_transit_route_config",
  "driver",
  "vehicle",
  "user",
  "session",
  "order_code_counter",
  "order",
  "trip",
  "trip_stop",
  "order_inventory_transaction",
  // This row includes the fromDate/toDate interval columns introduced by migration 1797000000002.
  "warehouse_storage_fee_config_version",
  "warehouse_storage_fee_activation",
  "warehouse_storage_fee_opening_lot",
  "warehouse_storage_fee_opening_exception",
  "warehouse_storage_fee_daily_rollup",
  "warehouse_storage_fee_rollup_dirty",
  "order_activity_log",
  "super_admin_intervention_audit",
  "daily_hub_operational_report",
  // This row syncs every column, including the daily draft metrics added by migration 1789140000000.
  "daily_regional_dispatch_report",
  "province_reference",
  // Includes the persisted five-field cronExpression column for configurable snapshot schedules.
  "cron_job_config",
  "cron_job_execution_log",
  "notification",
  "migrations",
];

// Danh mục 24 sequences PostgreSQL cần đồng bộ. Backend migration
// RepairSerialSequences1789180000000 also realigns serial sequences from
// table MAX(id) after any restore, preventing duplicate primary keys.
const SEQUENCE_NAMES = [
  "migrations_id_seq",
  "user_id_seq",
  "session_id_seq",
  "vehicle_id_seq",
  "driver_id_seq",
  "notification_id_seq",
  "order_id_seq",
  "trip_id_seq",
  "hub_id_seq",
  "hub_transit_route_config_id_seq",
  "order_code_counter_id_seq",
  "order_inventory_transaction_id_seq",
  "warehouse_storage_fee_config_version_id_seq",
  "warehouse_storage_fee_activation_id_seq",
  "warehouse_storage_fee_opening_lot_id_seq",
  "warehouse_storage_fee_opening_exception_id_seq",
  "order_activity_log_id_seq",
  "super_admin_intervention_audit_id_seq",
  "daily_hub_operational_report_id_seq",
  "daily_regional_dispatch_report_id_seq",
  "province_reference_id_seq",
  "cron_job_config_id_seq",
  "cron_job_execution_log_id_seq",
  "trip_stop_id_seq",
  "trip_code_sd_seq",
];

// Các bảng cấu hình/báo cáo Cronjob cần bảo toàn dữ liệu trên Dev nếu Prod chưa có bảng hoặc đang trống (0 bản ghi)
const CRON_PRESERVE_TABLES = [
  "daily_hub_operational_report",
  "daily_regional_dispatch_report",
  "cron_job_config",
  "cron_job_execution_log",
];

const targetTables = tablesArg
  ? tablesArg
      .replace("--tables=", "")
      .split(",")
      .map((t) => t.trim())
      .filter((t) => ALL_TABLES.includes(t))
  : ALL_TABLES;

function findLatestDevBackupForTable(backupsDir, tableName) {
  try {
    if (!fs.existsSync(backupsDir)) return null;
    const files = fs
      .readdirSync(backupsDir)
      .filter((f) => /^dev_backup_\d{8}_\d{6}\.json$/.test(f))
      .sort()
      .reverse();
    for (const file of files) {
      try {
        const fullPath = path.join(backupsDir, file);
        const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
        const tbl = parsed?.tables?.[tableName];
        if (tbl && Array.isArray(tbl.rows) && tbl.rows.length > 0) {
          return {
            file,
            tableData: tbl,
            sequences: parsed.sequences || {},
            migrations: parsed?.tables?.migrations || null,
          };
        }
      } catch {
        // skip corrupted backup file
      }
    }
  } catch {
    // ignore
  }
  return null;
}

function getTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}`;
}

async function relationExists(client, relName) {
  const res = await client.query(
    `SELECT to_regclass($1) IS NOT NULL AS exists`,
    [`public."${relName}"`],
  );
  return Boolean(res.rows[0]?.exists);
}

async function fetchTableData(client, tableName) {
  if (!(await relationExists(client, tableName))) {
    return { rows: [], columns: [], missingOnSource: true };
  }
  const res = await client.query(`SELECT * FROM "${tableName}"`);
  const columns = res.fields.map((f) => f.name);
  return { rows: res.rows, columns, missingOnSource: false };
}

async function fetchSequences(client) {
  const seqs = {};
  for (const seq of SEQUENCE_NAMES) {
    if (!(await relationExists(client, seq))) {
      continue;
    }
    const res = await client.query(
      `SELECT last_value, is_called FROM "${seq}"`,
    );
    seqs[seq] = res.rows[0];
  }
  return seqs;
}

async function realignSequencesToTableMax(client) {
  for (const sequenceName of SEQUENCE_NAMES) {
    if (!sequenceName.endsWith("_id_seq")) continue;
    if (!(await relationExists(client, sequenceName))) continue;

    const tableName = sequenceName.replace(/_id_seq$/, "");
    if (!(await relationExists(client, tableName))) continue;

    const result = await client.query(
      `SELECT MAX("id") AS max_id FROM "${tableName}"`,
    );
    const maxId = result.rows[0]?.max_id;
    const sequenceValue = maxId === null || maxId === undefined ? 1 : maxId;
    const isCalled = maxId !== null && maxId !== undefined;

    await client.query(
      `SELECT setval($1::regclass, $2::bigint, $3::boolean)`,
      [sequenceName, sequenceValue, isCalled],
    );
  }
}

function escapeSqlValue(val) {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "boolean") return val ? "TRUE" : "FALSE";
  if (typeof val === "number") return String(val);
  if (val instanceof Date) return `'${val.toISOString()}'`;
  if (typeof val === "object")
    return `'${JSON.stringify(val).replace(/'/g, "''")}'`;
  return `'${String(val).replace(/'/g, "''")}'`;
}

function generateSqlDump(dumpObj) {
  const lines = [
    "-- Spider Express Logistics TMS Database Dump",
    `-- Created at: ${dumpObj.timestamp}`,
    `-- Source: ${dumpObj.environment}`,
    "SET session_replication_role = 'replica';",
    "",
  ];

  for (const [table, data] of Object.entries(dumpObj.tables)) {
    const rows = data.rows || [];
    const columns = data.columns || [];
    if (rows.length === 0) continue;
    lines.push(`-- Table: ${table} (${rows.length} rows)`);
    const cols = columns.map((c) => `"${c}"`).join(", ");
    for (const r of rows) {
      const vals = columns.map((c) => escapeSqlValue(r[c])).join(", ");
      lines.push(`INSERT INTO "${table}" (${cols}) VALUES (${vals});`);
    }
    lines.push("");
  }

  lines.push("-- Sequences:");
  for (const [seq, meta] of Object.entries(dumpObj.sequences || {})) {
    lines.push(
      `SELECT setval('${seq}', ${meta.last_value}, ${meta.is_called ? "true" : "false"});`,
    );
  }
  lines.push("SET session_replication_role = 'origin';");
  return lines.join("\n");
}

async function insertRowsInChunks(
  client,
  tableName,
  columns,
  rows,
  chunkSize = 100,
) {
  if (!rows || rows.length === 0) return 0;

  const colNames = columns.map((c) => `"${c}"`).join(", ");
  let inserted = 0;

  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const valuePlaceholders = [];
    const values = [];

    chunk.forEach((row, rowIdx) => {
      const rowPlaceholders = [];
      columns.forEach((col, colIdx) => {
        const paramIndex = rowIdx * columns.length + colIdx + 1;
        rowPlaceholders.push(`$${paramIndex}`);
        let val = row[col];
        if (val !== null && typeof val === "object" && !(val instanceof Date)) {
          val = JSON.stringify(val);
        }
        values.push(val);
      });
      valuePlaceholders.push(`(${rowPlaceholders.join(", ")})`);
    });

    const query = `INSERT INTO "${tableName}" (${colNames}) VALUES ${valuePlaceholders.join(", ")};`;
    await client.query(query, values);
    inserted += chunk.length;
  }
  return inserted;
}

function checkHttpHealth(url) {
  return new Promise((resolve) => {
    const req = https.get(url, { timeout: 10000 }, (res) => {
      let body = "";
      res.on("data", (d) => (body += d));
      res.on("end", () => resolve({ status: res.statusCode, body }));
    });
    req.on("error", (err) => resolve({ status: 0, error: err.message }));
    req.on("timeout", () => {
      req.destroy();
      resolve({ status: 408, error: "Request Timeout" });
    });
  });
}

async function main() {
  const startTime = Date.now();
  const ts = getTimestamp();
  const backupsDir = path.resolve(rootDir, "backups");
  if (!fs.existsSync(backupsDir)) {
    fs.mkdirSync(backupsDir, { recursive: true });
  }

  console.log("=".repeat(70));
  console.log("🚀 RAILWAY TMS DATABASE SYNC: PRODUCTION -> DEV");
  console.log(
    `⏰ Khởi chạy: ${new Date().toLocaleString("vi-VN")} | Chế độ: ${isDumpOnly ? "DUMP ONLY" : "FULL SYNC"}`,
  );
  console.log("=".repeat(70));

  const prodClient = new Client({
    connectionString: PROD_DB_URL,
    connectionTimeoutMillis: 10000,
  });
  let devClient = null;

  try {
    console.log("\n[1/5] 🔌 Kết nối cơ sở dữ liệu...");
    await prodClient.connect();
    console.log("  ✅ Đã kết nối Production DB (caboose.proxy.rlwy.net:59375)");

    if (!isDumpOnly) {
      devClient = new Client({
        connectionString: DEV_DB_URL,
        connectionTimeoutMillis: 10000,
      });
      await devClient.connect();
      console.log("  ✅ Đã kết nối Dev DB (junction.proxy.rlwy.net:31094)");
    }

    // Bước 2: Sao lưu Dev DB
    if (!isDumpOnly && !isSkipBackup) {
      console.log(
        "\n[2/5] 💾 Sao lưu dữ liệu hiện tại của Dev DB (Non-locking snapshot)...",
      );
      await devClient.query("SET statement_timeout = '60000';");
      await devClient.query("SET lock_timeout = '4000';");
      await devClient.query(
        "BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;",
      );

      const devDump = {
        timestamp: new Date().toISOString(),
        environment: "development",
        tables: {},
        sequences: {},
      };

      for (const table of targetTables) {
        devDump.tables[table] = await fetchTableData(devClient, table);
      }
      devDump.sequences = await fetchSequences(devClient);
      await devClient.query("COMMIT;");

      const devJsonPath = path.join(backupsDir, `dev_backup_${ts}.json`);
      const devSqlPath = path.join(backupsDir, `dev_backup_${ts}.sql`);
      fs.writeFileSync(devJsonPath, JSON.stringify(devDump, null, 2), "utf8");
      fs.writeFileSync(devSqlPath, generateSqlDump(devDump), "utf8");
      console.log(
        `  ✅ Đã lưu snapshot Dev: ${path.basename(devJsonPath)} (${(fs.statSync(devJsonPath).size / 1024).toFixed(1)} KB)`,
      );
    } else if (!isDumpOnly && isSkipBackup) {
      console.log(
        "\n[2/5] ⏭️ Bỏ qua bước sao lưu Dev DB theo tùy chọn (--skip-backup)",
      );
    } else {
      console.log("\n[2/5] ⏭️ Bỏ qua thao tác với Dev DB (Chế độ Dump Only)");
    }

    // Bước 3: Dump Production DB (Zero-Lock Snapshot)
    console.log(
      "\n[3/5] 📦 Trích xuất dữ liệu từ Production DB (Non-locking REPEATABLE READ snapshot)...",
    );
    await prodClient.query("SET statement_timeout = '60000';");
    await prodClient.query("SET lock_timeout = '4000';");
    await prodClient.query(
      "BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;",
    );

    const prodDump = {
      timestamp: new Date().toISOString(),
      environment: "production",
      tables: {},
      sequences: {},
    };

    const prodCounts = {};
    for (const table of targetTables) {
      const data = await fetchTableData(prodClient, table);
      prodDump.tables[table] = data;
      prodCounts[table] = data.rows.length;
      console.log(
        `  - Bảng "${table.padEnd(28)}": ${String(data.rows.length).padStart(4)} bản ghi`,
      );
    }
    prodDump.sequences = await fetchSequences(prodClient);
    await prodClient.query("COMMIT;");
    console.log(
      "  🔓 Giao dịch đọc Production DB đã giải phóng an toàn (Zero Lock Duration)",
    );

    const prodJsonPath = path.join(backupsDir, `prod_backup_${ts}.json`);
    const prodSqlPath = path.join(backupsDir, `prod_backup_${ts}.sql`);
    fs.writeFileSync(prodJsonPath, JSON.stringify(prodDump, null, 2), "utf8");
    fs.writeFileSync(prodSqlPath, generateSqlDump(prodDump), "utf8");
    console.log(
      `  ✅ Đã lưu bản dump Production: ${path.basename(prodJsonPath)} (${(fs.statSync(prodJsonPath).size / 1024).toFixed(1)} KB)`,
    );

    if (isDumpOnly) {
      const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(
        `\n🎉 TRÍCH XUẤT DUMP PRODUCTION HOÀN TẤT TRONG ${elapsedSec}s!`,
      );
      return;
    }

    // Bước 4: Đồng bộ vào Dev DB
    console.log("\n[4/5] 🔄 Nạp dữ liệu Production vào Dev DB...");
    await devClient.query("BEGIN;");
    await devClient.query("SET session_replication_role = 'replica';");

    // Xác định các bảng cần bảo toàn trên Dev (do Prod chưa có bảng hoặc các bảng Cronjob trên Prod đang trống 0 bản ghi)
    const preservedTables = new Set();
    for (const table of targetTables) {
      const prodTable = prodDump.tables[table];
      const isMissingOnProd = Boolean(prodTable?.missingOnSource);
      const isEmptyCronTableOnProd =
        CRON_PRESERVE_TABLES.includes(table) &&
        (prodTable?.rows?.length || 0) === 0;
      if (isMissingOnProd || isEmptyCronTableOnProd) {
        preservedTables.add(table);
      }
    }

    // Lưu lại các bản ghi migrations trên Dev (và từ bản backup gần nhất) để không làm mất các migration mới trên nhánh dev
    let devAheadMigrations = [];
    if (await relationExists(devClient, "migrations")) {
      const devMigRes = await devClient.query(`SELECT * FROM "migrations"`);
      const prodMigNames = new Set(
        (prodDump.tables.migrations?.rows || []).map((r) => r.name),
      );
      const seenExtraNames = new Set();
      for (const r of devMigRes.rows) {
        if (!prodMigNames.has(r.name) && !seenExtraNames.has(r.name)) {
          devAheadMigrations.push(r);
          seenExtraNames.add(r.name);
        }
      }
      const backupWithExtraMigs = findLatestDevBackupForTable(
        backupsDir,
        "cron_job_config",
      );
      if (backupWithExtraMigs?.migrations?.rows) {
        for (const r of backupWithExtraMigs.migrations.rows) {
          if (!prodMigNames.has(r.name) && !seenExtraNames.has(r.name)) {
            devAheadMigrations.push(r);
            seenExtraNames.add(r.name);
          }
        }
      }
    }

    const tablesToOverwrite = targetTables.filter(
      (t) => !preservedTables.has(t),
    );

    // Lưu và tạm drop các secondary index (B-Tree, GIN) để tối ưu bulk insert và triệt tiêu lỗi posting list split (nbtdedup.c)
    const secondaryIndexesRes = await devClient.query(
      `SELECT tablename, indexname, indexdef 
       FROM pg_indexes 
       WHERE schemaname = 'public' 
         AND tablename = ANY($1)
         AND indexname NOT LIKE '%_pkey'
         AND indexname NOT IN (
           SELECT conname FROM pg_constraint WHERE contype IN ('p', 'u')
         )`,
      [tablesToOverwrite],
    );
    const secondaryIndexes = secondaryIndexesRes.rows;
    for (const idx of secondaryIndexes) {
      await devClient.query(`DROP INDEX IF EXISTS "${idx.indexname}" CASCADE;`);
    }

    // Xóa theo thứ tự ngược (TUYỆT ĐỐI KHÔNG xóa các bảng nằm trong preservedTables)
    const reverseTables = [...tablesToOverwrite].reverse();
    for (const table of reverseTables) {
      if (await relationExists(devClient, table)) {
        await devClient.query(`DELETE FROM "${table}";`);
      }
    }
    console.log(
      `  🧹 Đã làm sạch dữ liệu cũ trong ${tablesToOverwrite.length} bảng mục tiêu trên Dev DB (Bảo toàn ${preservedTables.size} bảng Dev-only/Cronjob)`,
    );

    // Chèn dữ liệu theo thứ tự xuôi
    const restoredSequencesFromBackup = {};
    for (const table of targetTables) {
      if (!(await relationExists(devClient, table))) {
        console.log(`  ⚪ Bảng "${table.padEnd(28)}": Chưa tồn tại trên Dev DB`);
        continue;
      }

      if (preservedTables.has(table)) {
        const countRes = await devClient.query(
          `SELECT count(*)::int as count FROM "${table}"`,
        );
        let currentDevCount = countRes.rows[0].count;
        if (currentDevCount === 0) {
          // Tự động phục hồi từ bản backup Dev gần nhất nếu bảng bị trống do lần sync trước
          const backupHit = findLatestDevBackupForTable(backupsDir, table);
          if (backupHit && backupHit.tableData.rows.length > 0) {
            currentDevCount = await insertRowsInChunks(
              devClient,
              table,
              backupHit.tableData.columns,
              backupHit.tableData.rows,
              100,
            );
            Object.assign(restoredSequencesFromBackup, backupHit.sequences);
            console.log(
              `  🛡️ Bảng "${table.padEnd(28)}": Đã khôi phục ${String(currentDevCount).padStart(4)} bản ghi từ ${backupHit.file}`,
            );
            continue;
          }
        }
        console.log(
          `  🛡️ Bảng "${table.padEnd(28)}": Bảo toàn ${String(currentDevCount).padStart(4)} bản ghi trên Dev`,
        );
        continue;
      }

      const { rows, columns } = prodDump.tables[table];
      if (rows && rows.length > 0) {
        const count = await insertRowsInChunks(
          devClient,
          table,
          columns,
          rows,
          100,
        );
        if (table === "migrations" && devAheadMigrations.length > 0) {
          await insertRowsInChunks(
            devClient,
            "migrations",
            columns,
            devAheadMigrations,
            100,
          );
          console.log(
            `  📥 Bảng "${table.padEnd(28)}": Đã chèn ${String(count).padStart(4)} bản ghi Prod + giữ ${devAheadMigrations.length} migration mới của Dev`,
          );
        } else {
          console.log(
            `  📥 Bảng "${table.padEnd(28)}": Đã chèn ${String(count).padStart(4)} bản ghi`,
          );
        }
      } else {
        console.log(`  ⚪ Bảng "${table.padEnd(28)}":    0 bản ghi`);
      }
    }

    // Cập nhật lại sequences
    console.log("  🔢 Cập nhật lại toàn bộ sequences...");
    const mergedSequences = {
      ...restoredSequencesFromBackup,
      ...prodDump.sequences,
    };
    for (const [seq, meta] of Object.entries(mergedSequences)) {
      if (meta && meta.last_value && (await relationExists(devClient, seq))) {
        await devClient.query(
          `SELECT setval('${seq}', ${meta.last_value}, ${meta.is_called ? "true" : "false"});`,
        );
      }
    }

    // Source sequence values can be lower than preserved Dev rows. Always
    // make the target sequence safe for the rows that actually remain.
    await realignSequencesToTableMax(devClient);

    if (
      devAheadMigrations.length > 0 &&
      (await relationExists(devClient, "migrations_id_seq"))
    ) {
      await devClient.query(
        `SELECT setval('migrations_id_seq', (SELECT COALESCE(MAX(id), 1) FROM "migrations"), true);`,
      );
    }

    // Tái tạo lại toàn bộ secondary index sau khi đã chèn xong dữ liệu
    if (secondaryIndexes.length > 0) {
      console.log(
        `  ⚡ Tái tạo lại ${secondaryIndexes.length} chỉ mục (B-Tree / GIN)...`,
      );
      for (const idx of secondaryIndexes) {
        await devClient.query(idx.indexdef);
      }
    }

    // Bước 5: Nghiệm thu đối soát (thực hiện ngay trước COMMIT để đảm bảo cô lập tuyệt đối với background workers)
    console.log("\n[5/5] 🔎 Đối soát số lượng bản ghi giữa Prod và Dev...");
    let mismatchCount = 0;

    console.log("-".repeat(60));
    console.log(
      `| ${"Tên bảng".padEnd(30)} | ${"Prod".padStart(8)} | ${"Dev".padStart(8)} | ${"Trạng thái".padStart(8)} |`,
    );
    console.log("-".repeat(60));

    for (const table of targetTables) {
      let devCount = 0;
      if (await relationExists(devClient, table)) {
        const res = await devClient.query(
          `SELECT count(*)::int as count FROM "${table}"`,
        );
        devCount = res.rows[0].count;
      }
      const prodCount = prodCounts[table];
      const isPreserved = preservedTables.has(table);
      const isDevAheadMigration =
        table === "migrations" &&
        devCount === prodCount + devAheadMigrations.length;
      const match =
        isPreserved || isDevAheadMigration || devCount === prodCount;
      if (!match) mismatchCount++;

      const statusLabel = isPreserved
        ? "KEEP 🛡️"
        : match
          ? "PASS ✅"
          : "FAIL ❌";

      console.log(
        `| ${table.padEnd(30)} | ${String(prodCount).padStart(8)} | ${String(devCount).padStart(8)} | ${statusLabel.padStart(8)} |`,
      );
    }
    console.log("-".repeat(60));

    await devClient.query("SET session_replication_role = 'origin';");
    // Bulk restore disables ledger triggers. Mark every activated Hub dirty so
    // preserved or restored rollups are rebuilt against the restored ledger.
    if (await relationExists(devClient, "warehouse_storage_fee_rollup_dirty")) {
      await devClient.query(`
        INSERT INTO "warehouse_storage_fee_rollup_dirty" ("hubId", "dirtyFrom")
        SELECT "hubId", "activationDate" FROM "warehouse_storage_fee_activation"
        ON CONFLICT ("hubId") DO UPDATE SET "dirtyFrom" = LEAST(
          "warehouse_storage_fee_rollup_dirty"."dirtyFrom", EXCLUDED."dirtyFrom")
      `);
    }
    await devClient.query("COMMIT");
    console.log("  ✅ Giao dịch nạp dữ liệu vào Dev DB đã COMMIT thành công!");

    // Health check Dev Backend
    console.log("\n🩺 Kiểm tra trạng thái sức khỏe Dev Backend API...");
    const healthRes = await checkHttpHealth(DEV_HEALTH_URL);
    console.log(
      `  Backend Health: ${healthRes.status === 200 ? "HTTP 200 OK ✅" : `HTTP ${healthRes.status} ⚠️`}`,
    );

    const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
    if (mismatchCount === 0) {
      console.log("\n" + "=".repeat(70));
      console.log(`🎉 ĐỒNG BỘ DATABASE PRODUCTION -> DEV THÀNH CÔNG 100%!`);
      console.log(`⏱️ Tổng thời gian thực hiện: ${elapsedSec}s`);
      console.log("=".repeat(70));
    } else {
      console.error(
        `\n⚠️ CẢNH BÁO: Có ${mismatchCount} bảng không khớp số lượng bản ghi!`,
      );
    }
  } catch (err) {
    console.error("\n❌ LỖI TRONG QUÁ TRÌNH THỰC THI:", err.message);
    if (prodClient) {
      try {
        await prodClient.query("ROLLBACK");
      } catch {}
    }
    if (devClient) {
      try {
        await devClient.query("ROLLBACK");
        console.log("  ⚠️ Đã ROLLBACK an toàn giao dịch trên Dev DB.");
      } catch {}
    }
    process.exit(1);
  } finally {
    try {
      await prodClient.end();
      if (devClient) await devClient.end();
    } catch {}
  }
}

main();
