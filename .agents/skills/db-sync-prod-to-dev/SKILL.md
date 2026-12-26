---
name: db-sync-prod-to-dev
description: >-
  Specialized skill for zero-lock PostgreSQL database dumping and synchronization from Production to Dev on Railway Cloud.
  Guarantees zero write blocking on Production via REPEATABLE READ snapshot isolation, lock timeouts, statement timeouts,
  foreign-key safe reverse-clean & forward-chunked restore, sequence realignment, and 26-table parity auditing.
  Triggers on: "dump db", "sync db", "đồng bộ database", "dump db production về dev", "không lock db", "db sync",
  "sao lưu dữ liệu prod", "db:sync:prod-to-dev", "dump prod".
version: 1.0.0
---

# Zero-Lock PostgreSQL Database Sync & Dump (`db-sync-prod-to-dev`)

> **Role**: Specialized Database Operations Specialist governing zero-impact, non-locking dumps and end-to-end synchronization from Production to Development databases for Spider Express Logistics TMS on Railway Cloud.

---

## 1. Zero-Lock Guarantees & Concurrency Architecture

Dumping a live production database while warehouse operators and drivers are actively scanning parcels, updating trips, and receiving inventory presents critical concurrency risks if not designed with strict non-locking mechanisms.

### PostgreSQL Lock Matrix & Zero-Lock Invariant

```
+-----------------------------+------------------------------------+--------------------------+
| Requested Lock Level        | Target PostgreSQL Operation         | Conflicts With Writers?  |
+-----------------------------+------------------------------------+--------------------------+
| ACCESS SHARE (Our Dump)     | SELECT in REPEATABLE READ snapshot | NO (Zero write blocking) |
| ROW EXCLUSIVE (Prod App)    | INSERT / UPDATE / DELETE           | NO (Zero read blocking)  |
| EXCLUSIVE / ACCESS EXCL     | ALTER TABLE / DROP / VACUUM FULL   | YES (Protected by timeout|
+-----------------------------+------------------------------------+--------------------------+
```

### The 4 Non-Locking Pillars Enforced:

1. **Point-in-Time Snapshot Isolation (`REPEATABLE READ READ ONLY`)**:
   - `pg_dump` and [`scripts/railway-db-sync.mjs`](file:///d:/Projects/logistics-website/scripts/railway-db-sync.mjs) issue:
     ```sql
     SET statement_timeout = '60000';
     SET lock_timeout = '4000';
     BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY;
     ```
   - **PostgreSQL MVCC (Multi-Version Concurrency Control)** ensures that `SELECT` reads from a frozen transaction snapshot. Production transactions continuing to perform `INSERT`, `UPDATE`, and `DELETE` write new tuple versions without being blocked or delayed.
   - All 23 relational tables share an exact identical point-in-time snapshot, preventing cross-table orphan records or transient foreign key drift.

2. **Anti-Lock Queue Cascading (`lock_timeout = 4000`)**:
   - In PostgreSQL, if an exclusive lock is requested (e.g., during migration or heavy index rebuild) and a long-running reader holds an `ACCESS SHARE` lock, subsequent write queries can get queued behind the exclusive lock request.
   - By enforcing `SET lock_timeout = '4000'`, if any table cannot acquire `ACCESS SHARE` within 4 seconds, the dump immediately aborts and releases all acquired locks rather than stalling production traffic.

3. **Read-Only Safety Guard**:
   - The session is explicitly marked `READ ONLY`. Zero write, DDL, or catalog modifications can occur against Production.

4. **Zero-Lock Clean Release**:
   - Immediate `COMMIT;` upon reading all tables and sequences. Transaction duration is minimized to seconds.

---

## 2. CLI Execution Runbook

### Mandatory Railway Environment Verification

Before every dump or sync, use Railway CLI to resolve and verify the PostgreSQL service in **both** Railway environments: `production` as the source and `dev` as the destination. Do not treat a URL in `.env`, `backend/.env`, or a previous run as proof of environment identity.

1. Resolve the Railway project ID and PostgreSQL service ID, then read variables with explicit `--project`, `--environment production`, and `--environment dev` scopes. Use the same PostgreSQL service in each environment.
2. In each environment, read `DATABASE_URL`, `RAILWAY_TCP_PROXY_DOMAIN`, and `RAILWAY_TCP_PROXY_PORT`. Keep raw variable output in memory; never print, log, or paste `DATABASE_URL` because it contains credentials.
3. Build the reachable connection URL for each environment by retaining the credentials and database from that environment's `DATABASE_URL`, and replacing its host and port with that environment's TCP proxy domain and port. Verify the database name and proxy endpoint belong to the intended environment. Do not rely on internal `*.railway.internal` hosts from a local machine.
4. Compare the resolved source and destination endpoints. If either environment, service, database name, or endpoint is missing or ambiguous, stop before connecting to either database.
5. Pass the two verified URLs only through process environment variables when launching the sync engine. The engine accepts `PROD_DATABASE_URL` and `DEV_DATABASE_URL`; do not put credentials in command-line arguments, shell history, or terminal output.

Example PowerShell flow (replace the project/service identifiers with those resolved for this project):

```powershell
$projectId = "<RAILWAY_PROJECT_ID>"
$service = "<POSTGRES_SERVICE_ID_OR_NAME>"
$prod = railway variable list --project $projectId --environment production --service $service --json | ConvertFrom-Json
$dev = railway variable list --project $projectId --environment dev --service $service --json | ConvertFrom-Json

function Get-PublicDatabaseUrl($vars) {
  if (-not $vars.DATABASE_URL -or -not $vars.RAILWAY_TCP_PROXY_DOMAIN -or -not $vars.RAILWAY_TCP_PROXY_PORT) {
    throw "Railway database URL or TCP proxy settings are missing."
  }
  $uri = [System.UriBuilder]$vars.DATABASE_URL
  $uri.Host = $vars.RAILWAY_TCP_PROXY_DOMAIN
  $uri.Port = [int]$vars.RAILWAY_TCP_PROXY_PORT
  return $uri.Uri.AbsoluteUri
}

$env:PROD_DATABASE_URL = Get-PublicDatabaseUrl $prod
$env:DEV_DATABASE_URL = Get-PublicDatabaseUrl $dev
try {
  node scripts/railway-db-sync.mjs
} finally {
  Remove-Item Env:PROD_DATABASE_URL -ErrorAction SilentlyContinue
  Remove-Item Env:DEV_DATABASE_URL -ErrorAction SilentlyContinue
}
```

When using Railway CLI, follow the `use-railway` skill: set `RAILWAY_CALLER=skill:use-railway@1.7.0` and one stable `RAILWAY_AGENT_SESSION` for all CLI calls in this sync. Use explicit project, environment, and service scope. `railway variable list --json` contains secrets, so only report sanitized host, port, and database name.

### Primary Method: Node.js Zero-Lock Snapshot Engine (Zero Dependencies)

The workspace provides [`scripts/railway-db-sync.mjs`](file:///d:/Projects/logistics-website/scripts/railway-db-sync.mjs), which executes completely without requiring external PostgreSQL CLI binaries (`pg_dump`/`psql`) on the host system:

```powershell
# 1. Full Synchronization: Dev Backup -> Prod Dump -> Dev Clean & Restore -> Parity Audit
npm run db:sync:prod-to-dev
# Or directly:
node scripts/railway-db-sync.mjs

# 2. Dump Only: Extract Prod snapshot to backups/prod_backup_<ts>.sql (No changes to Dev)
npm run db:dump:prod
# Or directly:
node scripts/railway-db-sync.mjs --dump-only

# 3. Fast Sync: Skip Dev backup step for high-tempo local/cloud testing (~10 seconds)
node scripts/railway-db-sync.mjs --skip-backup

# 4. Filtered Table Sync: Synchronize specific operational tables only
node scripts/railway-db-sync.mjs --tables=order,trip,trip_stop,order_inventory_transaction

# 5. Explicit Connection URLs (when running in isolated CI or remote runners)
node scripts/railway-db-sync.mjs --prod-url="postgresql://..." --dev-url="postgresql://..."
```

---

## 3. The 5-Phase End-to-End Lifecycle

```mermaid
flowchart TD
    P1["Phase 1: Pre-flight & Auth Resolution<br>(.env.railway & backend/.env)"] --> P2["Phase 2: Dev Safety Rollback Snapshot<br>(backups/dev_backup_*.json & .sql)"]
    P2 --> P3["Phase 3: Zero-Lock Prod Extraction<br>(REPEATABLE READ READ ONLY, lock_timeout=4s)"]
    P3 --> P4["Phase 4: Dev Atomic Clean & Restore<br>(session_replication_role=replica, reverse DELETE, forward INSERT)"]
    P4 --> P5["Phase 5: Sequence Alignment & Parity Audit<br>(setval across 20 seqs, row count comparison, Dev Health HTTP 200)"]
```

### Phase 1: Railway Environment & Connection Pre-flight
1. Resolve the PostgreSQL service and verify variables independently in Railway `production` and `dev` using the mandatory CLI procedure above.
2. Construct public TCP proxy URLs from each environment's own `DATABASE_URL`, `RAILWAY_TCP_PROXY_DOMAIN`, and `RAILWAY_TCP_PROXY_PORT`; inject these as `PROD_DATABASE_URL` and `DEV_DATABASE_URL` for the sync process.
3. Confirm sanitized source and destination host, port, and database name match the intended Railway environments before allowing the engine to connect. `.env.railway` may provide Railway CLI authentication, but a token or a connection URL from a local `.env` file does not establish which environment it targets.

### Phase 2: Dev Safety Rollback Snapshot
Before any target data is touched on Dev:
- Takes a full non-locking snapshot of the Dev database.
- Writes dual artifacts to `backups/`:
  - `dev_backup_<timestamp>.json`: Structured JSON for programmatic inspection.
  - `dev_backup_<timestamp>.sql`: Standard replayable SQL script.

### Phase 3: Zero-Lock Production Dump
- Connects to Production DB.
- Sets `lock_timeout = 4000` and starts `REPEATABLE READ READ ONLY` transaction.
- Reads 22 core domain tables in topological order:
  1. `role`
  2. `status`
  3. `file`
  4. `hub` (including the `available_report` selector flag added by backend migration `1796534497893`)
  5. `hub_transit_route_config`
  6. `driver`
  7. `vehicle`
  8. `user`
  9. `session`
  10. `order_code_counter`
  11. `order`
  12. `trip`
  13. `trip_stop`
  14. `order_inventory_transaction`
  15. `order_activity_log`
  16. `super_admin_intervention_audit` (append-only, no foreign keys)
  17. `daily_hub_operational_report`
  18. `daily_regional_dispatch_report` (including per-day stored and draft metrics)
  19. `province_reference`
  20. `cron_job_config` (including the persisted `cronExpression` schedule column)
  21. `cron_job_execution_log`
  22. `notification`
  23. `migrations`
- Reads 21 PostgreSQL sequence states (`last_value`, `is_called`).
- The current `ALL_TABLES` also includes the storage-fee config, activation, opening lots, daily rollups, and dirty markers. The two rollup tables have no serial sequences.
- The `warehouse_storage_fee_opening_exception` table follows the activation table and uses `warehouse_storage_fee_opening_exception_id_seq`.
- A restore disables triggers, so the sync marks each activated Hub dirty from its activation date before commit. The next report or job rebuilds its rollups from the restored ledger.
- Commits and releases production connection immediately (`COMMIT`).

### Phase 4: Atomic Restoration & Cronjob Reconciliation on Dev
To prevent foreign key constraint violations, circular cascade deadlocks, and loss of Dev-ahead Cronjob data on Dev:
1. `BEGIN;`
2. `SET session_replication_role = 'replica';` (temporarily disables trigger cascades).
3. **Dev-Only & Cronjob Table Protection (`CRON_PRESERVE_TABLES`)**:
   - Tables that do not yet exist on Production (`missingOnSource: true`) or Cronjob tables (`daily_hub_operational_report`, `cron_job_config`, `cron_job_execution_log`) that are empty on Production are **preserved (`KEEP 🛡️`)** on Dev and excluded from destructive `DELETE` operations.
   - If a preserved table on Dev is currently empty, the engine automatically restores it from the most recent non-empty `backups/dev_backup_*.json` snapshot.
   - Dev-ahead `migrations` records (migrations already applied on `dev` but not yet promoted to `master`) are automatically merged with Production `migrations`.
4. **Secondary Index Auto-Bypass**: Queries and temporarily drops all non-primary secondary indexes (B-Tree deduplication & GIN trigram) across overwritten tables, eliminating PostgreSQL posting list page split errors (`nbtdedup.c` / GIN) and accelerating bulk load by 10x.
5. Deletes existing data in **reverse topological order** for overwritten tables only.
6. Inserts new rows in **forward topological order** using parameterized chunks (`chunkSize = 100`).
7. **Automatic Cronjob Report Reconciliation (`reconcileCronReportsOnDev`)**: Immediately recalculates `daily_hub_operational_report` and `cron_job_execution_log` daily aggregates on Dev against the newly synced `order_inventory_transaction` rows (`18:00 D-1 -> 18:00 D GMT+7` cutoff) so Admin Operational Reports and Cronjob logs stay 100% consistent with Production transactions.
8. Realigns all sequences using `SELECT setval('seq_name', last_value, is_called)`. The backend migration `RepairSerialSequences1789180000000` additionally repairs each public `*_id_seq` from the restored table's `MAX(id)` before new sessions, reports, or operational rows are inserted.
9. **Secondary Index Auto-Recreation**: Rebuilds all saved secondary indexes across all tables in a single optimized pass.
10. Re-enables standard trigger validation: `SET session_replication_role = 'origin';`.
11. `COMMIT;` (Transaction rolls back completely if any table chunk fails).

### Phase 5: Verification & Parity Audit
- Performs instant row count parity checks between Prod and Dev across all 26 tables (`PASS ✅` for synced tables, `KEEP 🛡️` for preserved Dev-only/Cronjob tables).
- Issues bounded HTTP health probe to Dev Backend API (`https://backend-tms-core-dev.up.railway.app/api/v1/health`).
- Produces a tabular scorecard with `PASS ✅`, `KEEP 🛡️`, or `FAIL ❌`.

---

## 4. Native PostgreSQL CLI Alternative (`pg_dump` & `psql`)

If engineers or CI runners prefer using native PostgreSQL client binaries:

```powershell
# Step 1: Zero-lock Dump from Production
# Flags:
#   --no-owner --no-privileges : Strips railway-specific role ownership
#   --clean --if-exists        : Adds DROP IF EXISTS before CREATE
#   --lock-wait-timeout=4000   : Fails fast if table locked (anti-cascade)
#   --format=plain             : Produces readable SQL script
pg_dump "$PROD_DATABASE_URL" `
  --format=plain `
  --no-owner `
  --no-privileges `
  --clean `
  --if-exists `
  --lock-wait-timeout=4000 `
  --file="backups/prod_dump_zerolock.sql"

# Step 2: Restore into Dev DB
psql "$DEV_DATABASE_URL" -f "backups/prod_dump_zerolock.sql"
```

---

## 5. Troubleshooting & Safety Playbook

### Q1: What happens if an ALTER TABLE migration is executing on Production when dump starts?
- Thanks to `SET lock_timeout = '4000'`, the dump will wait at most 4 seconds for `ACCESS SHARE`.
- If the table is locked by DDL, the dump aborts with `canceling statement due to lock timeout`.
- **Result**: Production traffic NEVER queues up behind the dump. The dump can be retried once the migration completes.

### Q2: How to roll back Dev if the sync was performed by mistake?
Locate the automated snapshot generated in Step 2:
```powershell
# Restore previous Dev state using the saved snapshot:
psql "$DEV_DATABASE_URL" -f "backups/dev_backup_<timestamp>.sql"
```

### Q3: How to test the sync logic without modifying Dev?
Always use `--dump-only`:
```powershell
npm run db:dump:prod
# Or: node scripts/railway-db-sync.mjs --dump-only
```
This generates the full snapshot in `backups/` and exits without establishing any write connection to Dev.

---

## 6. Table & Model Schema Maintenance Protocol (Quy Chuẩn Đồng Bộ Khi Thay Đổi Model / Table)

> [!IMPORTANT]
> **Mandatory Schema Maintenance Invariant (`RULE-DB-SYNC-SCHEMA-01`)**:
> Whenever introducing, modifying, renaming, or dropping database entities/tables in NestJS TypeORM (`backend/src/**/*.entity.ts`) or adding new database migrations (`backend/src/database/migrations/*`), developers and AI agents MUST update the synchronization engine in lockstep:

### 4-Step Maintenance Checklist:

1. **Update `ALL_TABLES` in [`scripts/railway-db-sync.mjs`](file:///d:/Projects/logistics-website/scripts/railway-db-sync.mjs)**:
   - Insert new table names into `ALL_TABLES` adhering strictly to **Topological Foreign-Key Order**:
     - *Parent/Lookup tables first* (e.g., `role`, `status`, `hub`, `vehicle`).
     - *Dependent/Child transactional tables after* (e.g., `order`, `trip`, `trip_stop`, `order_inventory_transaction`).
   - If dropping a table: remove it from `ALL_TABLES`.

2. **Update `SEQUENCE_NAMES`**:
   - If the new table uses an auto-incrementing serial primary key (`id SERIAL` / `BIGSERIAL`), add the sequence identifier (e.g., `new_table_id_seq`) to `SEQUENCE_NAMES` in `scripts/railway-db-sync.mjs`.

3. **Index Safety Automation**:
   - The restore engine dynamically inspects `pg_indexes` to drop and recreate all non-primary secondary indexes (B-Tree deduplication & GIN) during restore. No manual index list updates are required.

4. **Audit & Verification**:
   - `warehouse_storage_fee_config_version` remains at its existing topological position. Migration `1797000000002` adds `fromDate` and nullable `toDate`; the sync engine introspects and transfers all columns, so these interval fields are included without adding a table or sequence.
   - `daily_regional_dispatch_report` stays at its existing topological position and has no new sequence; its new draft metric columns are included automatically because the sync engine reads and restores all columns (`SELECT *`).
   - Update table count and list in this skill (`.agents/skills/db-sync-prod-to-dev/SKILL.md`).
   - Run verification sync:
     ```powershell
     npm run db:sync:prod-to-dev
     ```
   - Verify that all tables achieve `PASS ✅` status and the Dev Backend API health probe returns HTTP 200 OK.
