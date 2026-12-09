# Warehouse stock metrics must survive outbound draft reservations

> **Màn hình liên quan**: Warehouse Orders list and order detail
> **Trạng thái**: Đã sửa và xác nhận trên Production; giữ bài E2E làm regression gate

## Nguyên nhân lỗi

Phép tổng hợp dòng đơn hàng đã trừ weight/volume của chuyến xuất nháp khỏi kg/m³ vật lý còn trong kho. Với đơn DTD2612-0009, bản ghi nhập và ledger đúng 1 kiện, 210 kg, 2 m³; draft xuất giữ chỗ toàn bộ kiện nên `effectiveHubStock = 0`, nhưng số kiện vẫn tính theo aggregation khác. Kết quả là số kiện đúng trong khi kg/m³ trên danh sách bị thành 0.

## Risk point / invariant

- Tồn vật lý (`on-hand`) và khả năng xuất (`effectiveHubStock`) là hai metric khác nhau.
- Draft xuất chỉ giữ chỗ khả năng xuất; không làm giảm kg/m³ vật lý. Chỉ outbound/transfer đã hoàn tất làm giảm số liệu ledger vật lý.
- Không dùng tồn khả dụng làm điều kiện để xóa weight/volume khỏi danh sách hoặc chi tiết.

## Kiểm thử chống tái phát

- Bài chính: `frontend/e2e/125-inbound-order-metrics-roundtrip.spec.ts` — tạo mới 1 kiện 210 kg / 2 m³, lập draft xuất đủ kiện, assert grouped API + list + detail giữ nguyên số liệu; đồng thời assert `pendingOutboundQuantity=1` và `effectiveHubStock=0`.
- Bài backend: `backend/src/orders/warehouse-order-group-metrics.spec.ts` — giữ kg/m³ khi aggregation không có hub context và có draft xuất đủ kiện.

## Tasks

- [x] Ghi nhận nguyên nhân và invariant vào `AGENTS.md` cùng `order-audit-agent`.
- [x] Giữ bài E2E và backend regression test làm quality gate bắt buộc cho thay đổi logic tồn kho.
- [x] Sửa phép tổng hợp backend để không trừ draft xuất khỏi tồn vật lý.
- [x] Dev: local và Cloud E2E đạt; auditor 50/50.
- [x] Production PR backend #116 đã merge; Railway backend deploy commit `702d12cd499d0f0ac4501e372b4f618f17cc7cb4` đạt SUCCESS và active.
- [x] Production UI xác nhận DTD2612-0009 hiển thị 1 / 1 kiện, 210 kg và 2 m³.
