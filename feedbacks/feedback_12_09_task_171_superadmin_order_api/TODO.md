# Audit API backend và thiết kế API SUPER_ADMIN

Audit toàn bộ API backend trên cả `origin/dev` và code local, sau đó thiết kế API riêng để SUPER_ADMIN can thiệp sâu vào đơn hàng, chuyến và tồn kho. Đầu ra là báo cáo có bằng chứng và thiết kế API; chưa triển khai code.

## Trong phạm vi

- Audit sâu toàn bộ API backend về route/contract, xác thực và RBAC, validation, nghiệp vụ, audit, hiệu năng và truy vấn.
- Thiết kế hệ API riêng cho SUPER_ADMIN để chỉnh dữ liệu đơn và can thiệp trạng thái, chuyến, tồn kho ở mọi trạng thái vòng đời.
- Các thao tác ảnh hưởng nhiều đơn/chuyến/tồn kho phải xem trước tác động trước khi xác nhận áp dụng.
- Đầu ra gồm báo cáo đánh giá và thiết kế đích; chưa bao gồm triển khai code.
- Nếu thiết kế cần schema audit mới, ghi rõ migration và cập nhật thứ tự bảng/sequence trong `scripts/railway-db-sync.mjs` cùng skill DB sync.
- So sánh API trên latest `origin/dev` với các khác biệt API trong workspace local; đánh dấu rõ kết luận nào thuộc Dev và kết luận nào chỉ thấy ở local.

## Hiện trạng đã khảo sát

- API backend bao gồm auth/session, orders, warehouse/inventory, trips/fleet, users/hubs/reference data, reports/cronjobs, notifications/mail, files và health; dùng global `/api` prefix và URI versioning.
- Một số điểm cross-cutting cần kiểm chứng trong audit: `RolesGuard` cho phép request đã xác thực đi qua route thiếu `@Roles` (ngoại trừ REPORT_VIEWER); ValidationPipe bật `whitelist` nhưng không bật `forbidNonWhitelisted`; throttling và pagination khác nhau theo module.
- Một số list/export cần đánh giá giới hạn tải; warehouse export có thể lấy tới 100.000 dòng. Các rủi ro query/N+1 mới là giả thuyết từ đọc code, cần đo query count/latency trước khi kết luận.
- API can thiệp SUPER_ADMIN hiện phân tán giữa `OrdersController`, `WarehouseController` và `TripsController`; chưa có một bề mặt quản trị đơn tập trung.
- Bảng activity log hiện đã có reason, actor, timestamp, old/new JSON nên có thể cấp summary cho feed hiện tại và audit đầy đủ cho SUPER_ADMIN. Entity chưa tự ép tính bất biến (`@BeforeUpdate` vẫn tồn tại); `safeLogActivity` còn có nhánh bỏ qua lỗi ghi log nên cần tách quy tắc cho thao tác quản trị bắt buộc audit.
- Snapshot đầy đủ của can thiệp SUPER_ADMIN sẽ lưu trong bảng audit riêng chỉ thêm bản ghi; activity log thường chỉ nhận sự kiện tóm tắt.
- Entity activity log có cột `bearerToken`; cần kiểm tra cách dùng, lưu trữ và loại bỏ token nhạy cảm trong audit tổng thể.
- `PATCH /orders/:id/admin-override` là mẫu tốt hiện có: yêu cầu lý do và cập nhật đơn, giao dịch điều chỉnh tồn kho, activity log trong một transaction TypeORM.
- Một số thao tác mạnh có audit chưa đồng nhất: xóa đơn có thể áp dụng ngoài trạng thái nháp; reconciliation dùng lý do cố định; xóa/khôi phục giao dịch tồn kho cho phép thiếu lý do.
- API sửa giao dịch hiện tại ghi rõ không sửa lịch sử đã xác nhận và hướng người dùng sang điều chỉnh hợp đồng/DCH. Yêu cầu SUPER_ADMIN sửa trực tiếp giao dịch gốc sẽ thay đổi giới hạn hiện có.
- Backend dùng NestJS + TypeORM. Hướng dẫn Prisma chỉ dùng làm nguyên tắc khái niệm; thiết kế phải theo transaction và entity hiện có.
- Các quan sát tổng quan hiện là kiểm kê source-level, chưa phải kết quả runtime/performance test.

Tham khảo: [`orders.controller.ts`](../../../backend/src/orders/orders.controller.ts), [`warehouse.controller.ts`](../../../backend/src/warehouse/warehouse.controller.ts), [`trips.controller.ts`](../../../backend/src/trips/trips.controller.ts), [`orders.service.ts`](../../../backend/src/orders/orders.service.ts).

## Quyết định

- API quản trị bao phủ **cả hai nhóm**: sửa dữ liệu đơn và xử lý trạng thái, chuyến, tồn kho.
- SUPER_ADMIN được phép sửa giao dịch tồn kho gốc; xóa giao dịch dùng xóa mềm để giữ lịch sử và khả năng khôi phục.
- SUPER_ADMIN được can thiệp đơn ở mọi trạng thái vòng đời, kể cả đã hoàn tất/giao xong.
- Các thao tác SUPER_ADMIN được tổ chức trong một nhóm route quản trị riêng.
- Nhóm route SUPER_ADMIN dùng endpoint riêng theo từng hành động, không gom vào một command endpoint tổng quát.
- Mỗi request chỉ can thiệp một đơn hoặc một dòng chuyến/giao dịch; không có thao tác bulk.
- Thao tác ảnh hưởng nhiều đơn, chuyến hoặc tồn kho cần xem trước phạm vi và thay đổi dự kiến trước khi xác nhận áp dụng.
- Nếu dữ liệu đổi sau preview, API tính lại theo dữ liệu hiện tại rồi áp dụng; không yêu cầu một lần xác nhận preview mới.
- Trạng thái có cả lệnh chuyển theo nghiệp vụ và thao tác force-set riêng; force-set phải xem trước tác động và ghi audit đầy đủ.
- Mọi thao tác can thiệp bắt buộc có lý do; audit giữ dữ liệu trước/sau, người thực hiện và thời điểm, không cho chỉnh sửa.
- Mọi can thiệp ghi đơn/chuyến/tồn kho và audit theo ACID trong cùng TypeORM transaction; lỗi ghi audit hoặc dữ liệu làm rollback toàn bộ thao tác.
- SUPER_ADMIN xem audit đầy đủ qua endpoint riêng; activity log hiện có chỉ hiển thị sự kiện tóm tắt.
- Audit can thiệp lưu trong bảng riêng append-only; schema mới phải được đưa vào DB sync theo thứ tự FK và sequence.
- Báo cáo và thiết kế được bàn giao để duyệt; triển khai code là phạm vi riêng sau đó.

## Kế hoạch sau khi duyệt brief

1. Xác định commit mới nhất của backend `origin/dev` và mã backend local; làm việc trên bản sao/đọc source để không đụng working tree đang có thay đổi.
2. Lập route inventory cho mọi NestJS controller, DTO và guard; đối chiếu với RBAC matrix, Swagger/API versioning, validation, response/error conventions, throttling, pagination và upload/export.
3. Rà các luồng ghi dữ liệu, đặc biệt đơn hàng, kho, chuyến, audit và xác thực đặc quyền: quyền truy cập, chuyển trạng thái, TypeORM transaction/ACID, khóa đồng thời, soft-delete, khôi phục, log và xử lý lỗi.
4. Đánh giá truy vấn, giới hạn tải, payload và chỉ mục; phân biệt rõ nhận định từ đọc source với kết quả đo read-only, không kết luận N+1/performance khi chưa có bằng chứng.
5. Viết [`API_AUDIT.md`](./API_AUDIT.md) với mức độ ảnh hưởng, endpoint/module liên quan, bằng chứng, sai khác giữa Dev và local, rủi ro và thứ tự khuyến nghị.
6. Viết [`SUPERADMIN_API_DESIGN.md`](./SUPERADMIN_API_DESIGN.md) với endpoint riêng theo hành động trong namespace quản trị; gồm chỉnh đơn, sửa/xóa mềm/khôi phục giao dịch gốc, chuyển trạng thái và force-set, preview cho thay đổi ảnh hưởng rộng, audit riêng append-only, activity summary, RBAC và lỗi API.
7. Mô tả transaction thực thi: đọc lại và tính tác động trên dữ liệu hiện hành, cập nhật đơn/chuyến/tồn kho cùng audit trong một TypeORM transaction; nếu bất kỳ ghi nào lỗi thì rollback toàn bộ. Ghi rõ yêu cầu migration và cập nhật DB sync nếu cần bảng audit mới.

## Tiêu chí hoàn tất

- Route inventory bao phủ toàn bộ controller/module ở hai baseline; các khác biệt local/API được tách riêng.
- Mỗi finding có evidence, severity, ảnh hưởng và đề xuất; giả thuyết chưa đo được được đánh dấu là chưa xác minh.
- Thiết kế target API thể hiện đầy đủ quyết định đã chốt về route, thao tác đơn lẻ, preview, force-set status, audit hai mức, và ACID.
- Báo cáo và thiết kế không chứa thay đổi code hoặc thao tác ghi DB/deploy.

## Scope update — 2026-12-09
The user later changed the requested deliverable to a localhost MVP. The implementation is tracked in `RESOLUTION.md`; the original whole-backend API audit and design report checklist above is not claimed as completed by this MVP.

## Completion update — 2026-12-10
The user explicitly requested the remaining audit/design deliverables and tests. The backend controller inventory/static audit is in [`API_AUDIT.md`](./API_AUDIT.md), the independent API target design is in [`SUPERADMIN_API_DESIGN.md`](./SUPERADMIN_API_DESIGN.md), and local Playwright/API evidence is in [`TEST_EVIDENCE.md`](./TEST_EVIDENCE.md). The order PATCH wait was addressed by returning after the committed intervention and refreshing only related Hub summaries asynchronously; the order update route now has a concrete runtime DTO. The targeted local suite passed 4/4 and the E2E code auditor scored 50/50. Cloud Dev/Production gates were not run. Findings still open for operational acceptance are listed in the audit report.
