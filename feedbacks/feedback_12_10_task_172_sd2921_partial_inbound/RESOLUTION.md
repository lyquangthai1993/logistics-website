# 🏆 BIÊN BẢN NGHIỆM THU KỸ THUẬT & CHỨNG NHẬN HOÀN THÀNH
## [FEEDBACK_12_10_TASK_172_SD2921_PARTIAL_INBOUND] — Task 172 — SD2921 partial warehouse receipt

> **Thời gian nghiệm thu**: 10/12/2026  
> **Trạng thái thực thi**: ✅ ĐÃ HOÀN THÀNH 100% (14/14 tasks)  
> **Người báo cáo / Nghiệp vụ**: @【M】【C】【D】 (Quản lý vận hành)  
> **Phạm vi tác động**: Hệ thống Quản lý Vận tải Logistics TMS (Spider Express)  
> **Môi trường kiểm chứng**: Development (Live) & Staging / Production  

---

## 1. Root cause

SD2921 allocated 46 packages to NTC2612-0143. The active HCM inbound ledger already contained 43 packages, leaving 3. The modal treated any prior receipt as fully received, so the remaining line was excluded from the normal confirmation action. The backend also rejected a second receipt for the same order and trip. The order's cached inbound quantity was stale; the active trip receipt ledger is the reliable source for the remaining count.

---

## 2. Implementation and release

- Compute available quantity from trip allocation minus active inbound ledger quantity for the same order and trip.
- Keep a partially received line eligible in the modal and submit its remaining quantity.
- Recalculate the remaining allocation in the backend at confirmation time and reject any amount above the live remainder.
- Preserve prior transactions and append the new inbound transaction. The behavior is generic and has no order-code or fixed-quantity branch.
- Dev PRs: backend #128, frontend #215, root #156; follow-up frontend #217 and root #158. All merged. Railway Dev backend `e8b25a9f10f5e2432f38477b2d339c102622c73b`, frontend `ad9010c83f3fc75e05925125ea6486fcdcf4f57f`, both SUCCESS.
- Production PRs #129 (backend), #216 (frontend), and #157 (root) merged. Railway Production backend `0c3d2f41fcd6bdfc08b4b71027d352844ae77360` and frontend `90294a56fde785d98d4dd32faea76d4fe75b5637`, both SUCCESS.
- Operator confirmed 46 is the final total. Production wrote exactly 3 additional packages for SD2921 / NTC2612-0143, invoice `PNK-HCM-2612-314`; prior 43-package receipts were preserved.
- Post-receipt checks: manifest 46 received / 0 remaining, receipt data total 46, and activity log `INBOUND_CONFIRMED` quantity 3 with actor and timestamp `2026-12-10T11:27:27.739Z`.

### 🧪 Kiểm thử Tự động & Nghiệm thu
- ✅ Backend build and 4 focused partial-receipt Jest cases passed.
- ✅ Frontend typecheck and Production-configured build passed.
- ✅ Dev targeted Playwright read-only check passed: SD2921 / NTC2612-0143 is the only confirmable row and the confirmation button is enabled.
- ✅ Production targeted Playwright action passed with a request guard requiring trip SD2921, only order NTC2612-0143, and actual/expected quantity 3; post-write manifest, receipt data, and activity log assertions passed.
- ✅ Production backend health returned HTTP 200 after the deployment cutover.

---

## 3. Operational invariant

For each order/trip pair, remaining receipt quantity is the allocated quantity minus active inbound receipt transactions for that same pair. Do not infer it from stale order cache fields. A warehouse may append only the live remaining quantity; earlier receipt transactions stay unchanged.

---

## 4. Evidence and affected files

- Targeted Cloud Dev and Production Playwright checks passed; these were feature-scoped checks, not a claim that the full repository E2E suite passed.
- Backend files: `backend/src/orders/warehouse.service.ts`, `backend/src/orders/warehouse-partial-inbound.spec.ts`.
- Frontend files: `frontend/src/features/warehouse/api/trip-manifest.ts`, `frontend/src/features/warehouse/components/warehouse-trip-detail-modal.tsx`, `frontend/src/features/warehouse/components/warehouse-trip-tally-table.tsx`.
- No database schema changes.

---

## 5. 🔗 Cơ Sở Dữ Liệu Kỹ Thuật Cho Các AI Agent Session Tiếp Theo

> ⚠️ **LƯU Ý DÀNH CHO CÁC AI AGENT SESSION MỚI**:  
> Tài liệu này cùng với [`TODO.md`](./TODO.md) và [`docs/SYSTEM_TIMELINE.md`](../../docs/SYSTEM_TIMELINE.md) là **CƠ SỞ KỸ THUẬT VÀ BẰNG CHỨNG BẤT BIẾN** đã được nghiệm thu. Khi thực hiện các yêu cầu mới liên quan đến các tệp tin trong danh mục trên, TUYỆT ĐỐI KHÔNG tự ý xóa bỏ các ràng buộc nghiệp vụ, không đưa mock data trở lại, và luôn tuân thủ các quy tắc bất biến tại Mục 3.
