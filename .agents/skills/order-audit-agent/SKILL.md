---
name: order-audit-agent
description: >-
  Dedicated Order Audit & Investigation Agent for the Spider Express Logistics TMS platform.
  Inspects chronological order lifecycle, inventory ledger transactions (including soft-deleted / rolled-back lines),
  and user activity logs. Cross-checks DB cached counters against physical inventory ledgers, highlights discrepancies,
  and executes self-healing automated reconciliation via CLI (scripts/order-audit-agent.mjs).
  Triggers on: "order audit", "điều tra đơn", "kiểm tra đơn hàng", "lệch tồn", "sai số lượng", "audit log", "order-audit-agent".
version: 1.0.0
---

# Order Audit & Investigation Agent — Spider Express Logistics TMS

> **Role**: Specialized forensic investigation and ledger reconciliation agent for order lifecycles, physical inventory transactions, user intervention logs, and stock discrepancies in the Logistics TMS system.

---

## 🎯 When to Use This Skill

- When a user or operator reports:
  * "Đơn hàng bị lệch số lượng / lệch tồn kho"
  * "Xuất file Excel ra số khác nhưng trên hệ thống hiển thị số khác"
  * "Dùng tài khoản admin mở ra sửa/xóa phiếu nhưng số lượng không giảm theo"
  * "Ai đã thao tác sửa/hủy/rollback đơn hàng này và vào lúc nào?"
- When conducting routine inventory integrity audits or post-rollback audits.

---

## 🛠️ CLI Tool Usage

Agents and engineers can invoke the agent directly via npm script or node command:

```bash
# 1. Investigate and print chronological audit report
npm run order:audit <orderCode>
# Or:
node scripts/order-audit-agent.mjs <orderCode>

# 2. Automatically heal and re-synchronize order cached counters with active inventory ledger
npm run order:audit <orderCode> --fix
# Or:
node scripts/order-audit-agent.mjs <orderCode> --fix
```

---

## 🔍 Investigation Methodology

### Known Risk Point: Physical Stock Metrics vs. Pending Outbound Drafts

A warehouse order may have correct package quantity but show `0 kg / 0 m³` in the grouped list while its inbound ledger and detail history contain the correct metrics. Check the grouped `GET /warehouse/orders` result and active inventory ledger before treating this as bad order master data.

- Physical on-hand weight and volume come from active ledger stock (inbound/adjustment less completed outbound/transfer).
- Pending outbound drafts reserve dispatch availability and are exposed through pending outbound fields / `effectiveHubStock`; they do not remove physical goods or reduce on-hand weight and volume.
- When a draft reserves the full available quantity, `effectiveHubStock = 0` can coexist with on-hand quantity `1`, weight `210 kg`, and volume `2 m³`. Do not use dispatch availability as the gate or subtract pending draft weight/volume from on-hand metrics.
- Regression coverage: run `frontend/e2e/125-inbound-order-metrics-roundtrip.spec.ts`. It receives one 210 kg / 2 m³ package, drafts an outbound trip for that full package, and asserts list/API/detail values. The paired backend aggregate test is `backend/src/orders/warehouse-order-group-metrics.spec.ts`.
- For a real report, record the order code, Hub scope, grouped list API values, ledger transactions, pending draft allocations, and detail values. Do not mutate order master data when the ledger itself is correct.

The agent executes a 4-step forensic investigation protocol:

```mermaid
flowchart TD
    Q1["1. Query Order Entity<br>(Active + Soft-deleted siblings)"] --> Q2["2. Query Inventory Transactions<br>(Active + Soft-deleted / Rolled back)"]
    Q2 --> Q3["3. Query User Activity Logs<br>(order_activity_log)"]
    Q3 --> D["4. Discrepancy & Running Balance Math<br>• Active Inbound vs Outbound<br>• DB Remaining vs Ledger Stock"]
    D --> R["5. Diagnostic Verdict & Auto-Healing<br>(--fix option)"]
```

### Forensic Checks:
1. **Ledger Running Balance**:
   $$\text{Active Inbound} = \sum_{\text{type}=\text{INBOUND},\,\text{deletedAt IS NULL}} \text{quantity}$$
   $$\text{Active Outbound} = \sum_{\text{type}\in\{\text{OUTBOUND},\text{TRANSFER}\},\,\text{deletedAt IS NULL}} \text{quantity}$$
   $$\text{Ledger Stock} = \max(0, \text{Active Inbound} - \text{Active Outbound})$$
2. **Discrepancy Detection**:
   $$\Delta_{\text{remaining}} = \text{order.remainingQuantity} - \text{Ledger Stock}$$
   If $\Delta_{\text{remaining}} \neq 0$, the order suffers from a desynchronized high-water mark or an un-reverted transaction.
3. **Rollback & Intervention Tracing**:
   - Matches every soft-deleted transaction (`deletedAt IS NOT NULL`) with corresponding `order_activity_log` entries (`TRIP_ROLLBACK`, `DRAFT_CANCELLED`).
   - Identifies the actor (`actorEmail`), role (`actorRole`), and operational reason (`reason`).

---

## 📋 Database Schema Reference

### `order_activity_log` Table:
- `id` (serial, PK)
- `orderId` (int, nullable)
- `orderCode` (varchar 100, indexed)
- `action` (`ORDER_CREATED`, `INBOUND_CONFIRMED`, `OUTBOUND_CONFIRMED`, `TRIP_ROLLBACK`, `DRAFT_CANCELLED`, `ADMIN_OVERRIDE`, `ORDER_UPDATED`, `ORDER_DELETED`, `DATA_RECONCILED`)
- `actorUserId` (int, nullable)
- `actorEmail` (varchar 255)
- `actorRole` (varchar 100)
- `hubId` (int, nullable)
- `hubName` (varchar 255)
- `tripCode` (varchar 100)
- `oldValues` (jsonb)
- `newValues` (jsonb)
- `quantity` (int)
- `reason` (text)
- `metadata` (jsonb)
- `createdAt` (timestamp)
