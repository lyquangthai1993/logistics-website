# Fix warehouse on-hand metrics when outbound drafts reserve stock

> **Màn hình liên quan**: Warehouse Orders list, order detail, inbound receipt, warehouse summary snapshot
> **Trạng thái**: Đã sửa, Dev E2E đạt; PR đưa bản sửa lên master sẽ để mở chờ duyệt

## Root cause

The warehouse order aggregation used pending outbound draft reservations when calculating per-order physical on-hand weight and volume. For DTD2612-0009, a pending full-quantity draft caused the list row to display 0 kg / 0 m³ even though the inbound ledger and Production database held 210 kg / 2 m³. Quantity remained correct because it used a different aggregate.

## Tasks

- [x] Confirm Production order DTD2612-0009 has one inbound package, 210 kg and 2 m³ in the order and receipt ledger; no Production data was changed.
- [x] Fix warehouse fallback aggregation so pending outbound drafts do not remove physical on-hand kg / m³; keep reservation availability separate.
- [x] Add focused backend regression coverage and warehouse order list screenshot coverage to the E2E flow.
- [x] Run focused backend Jest, backend build, local E2E, and E2E auditor.
- [x] Merge backend PR #115 and frontend PR #187 to Dev; verify exact Railway deployment commits are SUCCESS and active, backend health HTTP 200.
- [x] Run Cloud Dev E2E for a newly received 1 package (210 kg, 2 m³) with a full-quantity outbound draft; verify list, API, and detail, capture screenshots, and pass the E2E auditor.
- [x] Prepare a separate master promotion PR and leave it open and unmerged.
- [ ] After the master PR is reviewed and merged, verify Railway Production cutover and confirm DTD2612-0009 displays 1 package, 210 kg, and 2 m³ on the list and detail.
