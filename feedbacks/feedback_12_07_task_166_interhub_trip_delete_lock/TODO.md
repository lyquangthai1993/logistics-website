# Task 166 — Khóa quyền hủy trip luân chuyển liên Hub

## 📌 Bối cảnh nghiệp vụ

Trip `SD2698` được tạo tại HCM và có điểm nhận Hưng Yên. Khi tài khoản kho Hưng Yên hủy trip từ màn hình Nhập kho, trip biến mất khỏi hệ thống vì luồng hủy đã xóa mềm bản ghi trip theo `tripCode` trên toàn hệ thống. Điểm dừng của Hub nhận không đồng nghĩa với quyền sở hữu trip.

## 🔍 Phân tích nguyên nhân

- Nút Hủy nháp ở màn hình Nhập kho gọi `DELETE /api/v1/warehouse/inbound/drafts/:tripCode`.
- API trước đây cho phép Hub nhận có `trip_stop` PENDING rồi xóa các điểm dừng và trip cùng `tripCode` trên toàn hệ thống.
- API hủy nháp Xuất kho đã kiểm tra Hub nguồn, nhưng chưa trả đúng cảnh báo nghiệp vụ khi Hub khác thao tác.
- Trip `TRANSFER` thuộc quyền hủy của Hub nguồn. Hub nhận và Hub trung chuyển chỉ xử lý điểm dừng của Hub mình.

## 🎯 Quy tắc và tiêu chí chấp nhận

1. Hub nguồn được phép hủy trip nháp `TRANSFER`.
2. Hub nhận hoặc Hub trung chuyển không thể hủy/xóa trip `TRANSFER`, kể cả gọi API trực tiếp.
3. Khi Hub không sở hữu nguồn trip thử hủy, API trả HTTP 403 và thông báo chính xác: `trip luân chuyển, không được xóa`.
4. Từ màn hình Nhập kho, thông báo API được hiển thị bằng toast; dữ liệu trip và các điểm dừng không bị thay đổi.
5. Super Admin giữ quyền quản trị hiện hành.
6. Trip không thuộc loại `TRANSFER` tiếp tục theo luồng hủy hiện hữu.
7. Không thay đổi schema dữ liệu, migration hoặc ma trận RBAC.

## 🧪 Kịch bản Playwright / API

1. Đăng nhập bằng tài khoản kho HCM.
2. Tạo một đơn nháp có đích Hưng Yên và tạo trip nháp `TRANSFER`.
3. Đăng nhập bằng tài khoản kho Hưng Yên.
4. Thử hủy trip qua API Nhập kho; xác nhận HTTP 403 và đúng câu cảnh báo.
5. Xác nhận trip vẫn còn hoạt động bằng thao tác dọn dẹp từ tài khoản Hub nguồn.
6. Dọn đơn nháp và trip thử nghiệm.

## 🔟 Ma trận tình huống biên

| # | Tình huống | Kết quả mong đợi |
|---|---|---|
| 1 | Hub nguồn hủy trip `TRANSFER` đang PENDING | Cho phép hủy theo luồng hiện tại |
| 2 | Hub nhận hủy trip `TRANSFER` đang PENDING | HTTP 403, đúng cảnh báo; trip còn nguyên |
| 3 | Hub trung chuyển khác Hub nguồn hủy trip | HTTP 403, đúng cảnh báo; trip còn nguyên |
| 4 | Người dùng gọi trực tiếp API thay vì dùng UI | Backend vẫn chặn |
| 5 | Hub nguồn hủy sau bước kiểm tra ban đầu trong khi Hub nhận đang chờ khóa | Vẫn phát hiện trip luân chuyển đã xóa mềm và từ chối Hub nhận; không xóa đơn nháp |
| 6 | Trip có nhiều dòng `trip` cùng `tripCode` | Quyền được xác định theo Hub nguồn của trip; không xóa một phần |
| 7 | `originHubId` bị thiếu trên trip `TRANSFER` | Từ chối với HTTP 403 cho tài khoản Hub |
| 8 | Super Admin hủy trip nháp `TRANSFER` | Giữ quyền quản trị hiện hành |
| 9 | Trip `OUTBOUND` thông thường bị Hub nhận thao tác hủy | Không áp dụng khóa riêng của `TRANSFER`; giữ quy tắc hiện có |
| 10 | Trip đã xuất kho hoặc không còn là trip nháp | Giữ chốt chặn trạng thái hiện có; không xóa ledger |

## ✅ Tiến độ và bằng chứng

- [x] Tách nhánh `fix/task-166-hub-transfer-trip-delete` từ `master` trong root, backend và frontend.
- [x] Thêm backend guard có kiểm tra Hub nguồn bên trong transaction và khóa dòng trip.
- [x] Thêm unit test chặn Hub khác Hub nguồn qua cả API Nhập kho và Xuất kho; xác nhận nội dung HTTP 403.
- [x] Backend unit test (2/2) và build đã đạt; lint spec mới đạt. ESLint toàn file service còn 23 lỗi ở các đoạn ngoài thay đổi.
- [x] Thêm Playwright API spec cho luồng HCM → Hưng Yên; format và lint spec đạt.
- [x] Chạy Playwright E2E trên checkout feature: 1/1 đạt, gồm xác nhận Hub Hưng Yên nhận HTTP 403 và đúng cảnh báo.
- [ ] Chạy E2E auditor và hoàn thiện quality gate local.
- [ ] Sau khi local gate đạt và có yêu cầu release: PR vào `dev`, xác minh deploy và chạy Cloud Dev E2E.
- [ ] Khi toàn bộ điều kiện nghiệm thu đạt: tạo `RESOLUTION.md` và cập nhật `docs/SYSTEM_TIMELINE.md`.

## Phạm vi tệp dự kiến

- Backend: `src/orders/warehouse.service.ts`, `src/orders/warehouse-trip-draft-delete.spec.ts`.
- Frontend: `e2e/120-interhub-trip-delete-guard.spec.ts`.
- Root: hồ sơ task này; timeline chỉ cập nhật sau nghiệm thu hoàn chỉnh.
