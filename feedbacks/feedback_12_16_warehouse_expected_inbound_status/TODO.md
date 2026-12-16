# Feedback 16/12/2026 — Đồng bộ “Dự kiến nhập kho” với “Đơn nháp”

**Trạng thái:** Đã truy nguyên, sửa và xác minh E2E trên localhost; chưa phát hành Cloud Dev.
**Task ID:** Chưa được cung cấp.
**Nguồn:** Trao đổi Telegram ngày 16/12/2026 và hai ảnh đính kèm được lưu trong thư mục này.

## 1. Bối cảnh vận hành và ý kiến người dùng

Người dùng phản ánh số liệu/bản ghi ở khu vực **Tình hình hàng hóa → Dự kiến nhập kho** không khớp với thông tin trong **Đơn hàng kho**. Phần trao đổi thống nhất rằng tên và nội dung cần thể hiện đúng **Đơn nháp**; không gộp các đơn/chuyến luân chuyển đang chờ nhập kho vào nhóm này.

Các ý kiến liên quan:

> “cái này nó lại sai sai rồi ông ơi.”
> “không đúng với thông tin trong phần đơn hàng kho”
> “cái đơn nháp - dự kiến về kho nó lệch dữ luôn ấy”
> “như vậy mình phải sửa cái chỗ dự kiến nhập kho = đơn nháp. bỏ cái chờ nhập kho đi”
> “Vậy mình sửa chính xác lại thành ‘Đơn nháp’ cho chính xác trạng thái luôn nha, vụ trung chuyển sẽ không dính vô khúc này nữa”
> “ok ông”

Người dùng cũng báo tài khoản thường còn thấy một số mục **Chờ nhập kho** liên quan đến luân chuyển. Theo trao đổi, trước đây chỉ ẩn hai màn hình Nhập kho/Xuất kho; cần kiểm tra riêng phạm vi hiển thị tại **Đơn hàng kho** và các bộ đếm/báo cáo.

## 2. OCR ảnh và tài khoản kiểm thử

### Ảnh 1 — Báo cáo vận hành

- Màn hình Báo cáo vận hành, Hub **Andromeda Hub - HCM**, khoảng thời gian 01/12/2026–31/12/2026.
- Khu vực khoanh đỏ là **Tình hình hàng hóa**, có tab **Hàng tại kho**, **Dự kiến nhập kho**, **Tất cả**; ảnh đang hiển thị số liệu Hàng tại kho.
- Dòng chú thích cho biết số liệu tự chốt lúc 06:00 hằng ngày; ảnh có thời điểm chốt 14:24 ngày 16/12/2026.
- Tài khoản theo Hub trong ảnh báo cáo là quyền quản trị/toàn hệ thống; E2E kiểm tra báo cáo dùng `USER_ADMIN`.

### Ảnh 2 — Đơn hàng kho

- Màn hình `/dashboard/warehouse/orders`, tài khoản **Quản lý Kho TP.HCM**; Hub là Andromeda Hub - HCM.
- Bảng có 63 đơn. Các dòng đầu hiển thị nhãn **Đơn nháp**; những dòng sau có nhãn **Chờ nhập kho**, gồm nhiều mã đơn và điểm nhận khác nhau.
- Tài khoản kiểm thử Hub-scoped tương ứng là `USER_WAREHOUSE_HCM` (`warehouse_hcm`). Dùng đúng tài khoản này để xác minh khả năng nhìn thấy các dòng trong Đơn hàng kho; không dùng `USER_ADMIN` thay cho kiểm tra giới hạn Hub.

Ảnh gốc của feedback được lưu tại [`screenshot_01_operational_report.png`](./screenshot_01_operational_report.png) và [`screenshot_02_warehouse_orders.png`](./screenshot_02_warehouse_orders.png).

## 3. Phân tích nguyên nhân gốc (RCA)

- **Đã xác định nguồn dữ liệu:** Ảnh 1 là panel **Tình hình hàng hóa** của `/dashboard/admin/reports`, đọc snapshot từ `GET /admin/reports/regional-dispatch`; nút đồng bộ gọi endpoint refresh cùng snapshot. Các số có `calculatedAt`. Danh sách Đơn hàng kho đọc API live `/warehouse/orders` theo Hub và bộ lọc trạng thái.
- **Nguyên nhân gốc:** Query tạo `rawDraftOrders` trong `AdminReportsService` đã đưa trạng thái `PENDING_INBOUND` và mọi `trip_stop` đang `PENDING` vào tập draft. Vì vậy chuyến luân chuyển đang chờ ở Hub nhận bị tính chung với đơn nháp. Bộ lọc DRAFT phía Đơn hàng kho dựa trên trạng thái hiệu lực tại Hub; trạng thái `PENDING_INBOUND` được hiển thị riêng là **Chờ nhập kho**.
- **Quyết định phạm vi:** Panel và tab báo cáo phải gọi đúng **Đơn nháp** và khớp các đơn có trạng thái hiệu lực DRAFT tại Hub. Đơn/chuyến **Chờ nhập kho** (kể cả luân chuyển) không thuộc tập Đơn nháp. Chúng vẫn có thể xuất hiện trong danh sách Tất cả hoặc bộ lọc chờ nhập kho theo quyền Hub; feedback chưa yêu cầu ẩn chúng khỏi toàn bộ Đơn hàng kho nên không đổi quyền truy cập hay danh sách all-status.
- **Quy tắc phân loại:** Đơn có trạng thái thô `DRAFT`, `PENDING` hoặc `WAITING` chỉ thuộc Đơn nháp tại Hub tạo/đang quản lý; một bản ghi chuyến `INBOUND` chưa nhận, chưa có giao dịch nhập kho, cũng là đơn nháp tại Hub đó. Không đưa pending trip stop ở Hub đích vào draft. Trạng thái hiệu lực `PENDING_INBOUND` được giữ riêng.
- **Trạng thái submodule:** Đã khởi tạo submodule từ các gitlink hiện tại và cập nhật nhánh local `dev` theo `origin/dev`; không còn bị chặn đọc mã nguồn.

### Tài liệu lịch sử liên quan

- `feedbacks/feedback_11_28_task_128_interhub_draft_visibility/TODO.md` và `RESOLUTION.md`: chuyến luân chuyển nháp bị ẩn khỏi màn Nhập kho của Hub nhận cho đến khi Hub nguồn xác nhận.
- `feedbacks/feedback_12_08_interhub_inbound_hy/TODO.md` và `RESOLUTION.md`: expected inbound stop chỉ xuất hiện sau xác nhận xuất; xác nhận phạm vi này không tự động đồng nghĩa báo cáo “Dự kiến nhập kho” phải chứa chuyến chờ nhập.
- Thực hiện quy trình dữ liệu báo cáo theo `.agents/rules/report-data-workflow.md`: xác định API canonical và nguồn live/snapshot trước khi so sánh số liệu; nếu Warehouse Orders dùng snapshot thì ghi lại `calculatedAt`.

## 4. Phạm vi yêu cầu và checklist

- [x] Xác định API canonical: báo cáo vận hành dùng snapshot regional-dispatch; Đơn hàng kho dùng API live theo trạng thái hiệu lực Hub.
- [x] Chốt phạm vi: báo cáo/tabs draft chỉ tính đơn nháp; giữ các dòng chờ nhập kho ở Tất cả/bộ lọc chờ nhập kho, không đổi RBAC.
- [x] Sửa query snapshot để chỉ chọn đơn hiệu lực DRAFT tại Hub; bỏ pending trip stops tại Hub nhận và trạng thái `PENDING_INBOUND`.
- [x] Đổi tên hiển thị **Dự kiến nhập kho** thành **Đơn nháp** trong biểu đồ, bộ lọc trạng thái và file Excel.
- [x] Đổi bộ lọc/bộ đếm **Đơn nháp** của Đơn hàng kho chỉ tính trạng thái hiệu lực `DRAFT`; trạng thái **Chờ nhập kho** vẫn ở nhóm riêng.
- [x] Đảm bảo cùng Hub, cùng thời điểm đồng bộ thì mã đơn nháp của snapshot và danh sách live có thể đối chiếu; ghi lại `calculatedAt`.
- [x] Thêm kiểm thử E2E hồi quy đối chiếu Admin snapshot với API live của tài khoản thủ kho HCM.
- [x] Chụp bằng chứng mới từ dữ liệu thật, không dùng ảnh trống làm bằng chứng.

## 5. Thiết kế kiểm chứng E2E (cần hoàn thiện sau khi xác định API)

**Playwright spec:** `frontend/e2e/task-179-warehouse-draft-report-parity.spec.ts`.
**Kiểm thử báo cáo:** đăng nhập `USER_ADMIN`; chọn Andromeda Hub - HCM, khoảng ngày phù hợp; đồng bộ/chờ snapshot theo quy trình hiện hành; ghi `calculatedAt`.
**Kiểm thử Đơn hàng kho:** đăng nhập `USER_WAREHOUSE_HCM`; giữ Hub HCM và lọc các trạng thái liên quan. Dữ liệu phải có tối thiểu một đơn thuộc từng trạng thái để chứng minh phân biệt.

1. Chuẩn bị/nhận diện dữ liệu thật ở HCM gồm đơn hiệu lực `DRAFT`, đơn/chuyến `PENDING_INBOUND` đến Hub, và chuyến luân chuyển đang chờ xác nhận; không sửa hoặc xóa dữ liệu vận hành sẵn có.
2. Đăng nhập `USER_ADMIN`, mở Báo cáo vận hành, chọn Andromeda Hub - HCM và khoảng ngày chứa dữ liệu kiểm tra.
3. Đồng bộ hoặc đợi snapshot theo quy trình được xác minh; ghi lại `calculatedAt` và nguồn API canonical.
4. Mở tab **Đơn nháp** và đối chiếu mã đơn/khối lượng/thể tích với tập trạng thái hiệu lực `DRAFT` tại HCM.
5. Xác nhận chuyến luân chuyển còn nháp/chưa xác nhận xuất và mọi `PENDING_INBOUND` không bị tính vào tập đơn nháp; chuyến đã xác nhận xuất tuân theo quy tắc expected inbound riêng của màn Nhập kho.
6. Đăng nhập `USER_WAREHOUSE_HCM`, mở Đơn hàng kho và lọc cùng nhóm đơn; xác nhận đúng mã đơn nháp và các dòng Chờ nhập kho được phân biệt rõ theo quyết định nghiệp vụ.
7. Dùng API assertions để so sánh tập mã đơn, không chỉ tổng số; kiểm tra response/status, bộ lọc Hub và trạng thái chuyến.
8. Đóng/mở lại màn hình hoặc tải lại dữ liệu; xác nhận query/cache không làm số liệu cũ quay lại.
9. Assert giao diện có ít nhất một dòng dữ liệu phù hợp (`expect(count).toBeGreaterThan(0)`); chụp ảnh thật tại `feedbacks/feedback_12_16_warehouse_expected_inbound_status/screenshot_*_verified.png`.
10. Chạy regression cho danh sách chuyến inbound Hub nhận: chuyến luân chuyển chỉ xuất hiện sau khi Hub nguồn xác nhận xuất.

### Ma trận Edge Cases

| ID | Trường hợp | Kết quả mong đợi |
|---|---|---|
| EC-01 | Không có đơn nháp trong Hub/khoảng ngày | Báo cáo hiển thị trạng thái rỗng/0, không lấy đơn chờ nhập bù vào. |
| EC-02 | Số đơn nháp bằng 0, nhưng có chuyến chờ nhập | “Đơn nháp” phản ánh 0; chuyến chờ nhập không được tính thay thế. |
| EC-03 | Đơn thuộc Hub khác | Không xuất hiện trong báo cáo HCM hoặc dữ liệu của tài khoản HCM. |
| EC-04 | Chuyến luân chuyển còn nháp tại Hub nguồn | Không được tính như đơn nháp tại Hub nhận. |
| EC-05 | Chuyến luân chuyển đã xác nhận xuất | Expected inbound của màn Nhập kho hoạt động theo quy tắc riêng; không làm sai nhóm đơn nháp báo cáo. |
| EC-06 | Đơn/chuyến chờ nhập kho không phải luân chuyển | Trạng thái vẫn được phân loại riêng, không đổi thành `DRAFT`. |
| EC-07 | Dữ liệu đơn thiếu trường tùy chọn (địa chỉ/ghi chú) | Đối chiếu trạng thái không phụ thuộc trường tùy chọn. |
| EC-08 | Admin đổi Hub hoặc khoảng thời gian | Bộ lọc và số liệu cập nhật đồng bộ; không giữ tập đơn của Hub/khoảng cũ. |
| EC-09 | Snapshot cũ hoặc đồng bộ trùng lúc có cập nhật trạng thái | Báo cáo ghi đúng `calculatedAt`; sau đồng bộ hoàn tất phải theo trạng thái mới, không đếm đôi. |
| EC-10 | Tài khoản thường mở lại trang sau khi cache có dữ liệu cũ | Danh sách và bộ đếm làm mới theo quyền Hub và trạng thái hiện thời. |

## 6. Ghi nhận thực hiện

- Đã lưu hai ảnh đính kèm gốc của feedback vào thư mục này.
- Đã đối chiếu hồ sơ lịch sử Task 128 và Task 169 để ghi giới hạn của quy tắc expected inbound hiện có.
- Đã sửa snapshot regional-dispatch, trạng thái DRAFT trong tổng hợp Đơn hàng kho, nhãn báo cáo và file Excel; đã thêm E2E parity cho `USER_ADMIN` và `USER_WAREHOUSE_HCM`.
- **Kiểm tra đã chạy:** backend build PASS; frontend typecheck và production build PASS; backend `admin-reports.service.spec.ts` PASS (3/3); frontend Oxlint trên các tệp đã sửa PASS; E2E spec được liệt kê thành công và E2E auditor đạt 50/50.
- **Giới hạn kiểm tra:** chưa chạy E2E vì local backend không khởi động được khi workspace thiếu `DATABASE_TYPE`, `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `DATABASE_NAME`; `.env.test` cũng không có. `npm run dev:ensure` đã khởi động frontend nhưng backend health vẫn DOWN. Chưa xác minh snapshot hoặc danh sách bằng dữ liệu DB thật, chưa có `screenshot_*_verified.png`.
- Backend lint toàn repo FAIL với 269 lỗi lint/format baseline; lint riêng `admin-reports.service.ts` và `operational-ledger.service.ts` PASS. `warehouse.service.ts` có lỗi format/lint sẵn có ngoài thay đổi nhỏ ở nhóm status; backend production build PASS.
- Chưa chạy E2E Cloud Dev, chưa tạo PR/merge/deploy và chưa thay đổi DB.

### Cập nhật xác minh local 16/12/2026

- Cấu hình PostgreSQL local có sẵn: `C:\Projects\logistics-website\backend\.env` (chỉ dùng làm đường dẫn; không sao chép hoặc ghi giá trị bí mật). PostgreSQL chạy trong container local `backend-postgres-1`, backend health trả HTTP 200.
- Frontend/backend preflight PASS. E2E chạy bằng dữ liệu PostgreSQL local thật, không dùng mock.
- E2E gọi đồng bộ snapshot thành công (HTTP 200), đọc `GET /admin/reports/regional-dispatch` và đối chiếu với API live `GET /warehouse/orders?status=DRAFT` của `USER_WAREHOUSE_HCM`.
- E2E FAIL ở assertion parity: danh sách live có thêm 4 mã so với snapshot: `DFT51-8863`, `NMT2612-0110`, `PML2612-0094`, `PML2612-0095`. Vì vậy chưa ghi nhận parity PASS và chưa đánh dấu ảnh runtime là bằng chứng nghiệm thu.
- Cần tiếp tục truy nguyên vì sao snapshot sau đồng bộ vẫn thiếu 4 đơn DRAFT này; sau khi sửa, chạy lại E2E tới khi hai tập mã khớp, rồi mới chụp/lưu ảnh `*_verified.png`. Chưa chạy Cloud Dev, chưa tạo PR/merge/deploy và chưa thay đổi schema/database.

## Kết quả truy nguyên và xác minh E2E — 16/12/2026

### RCA của 4 mã ban đầu

- `NMT2612-0110`, `PML2612-0094`, `PML2612-0095`: trạng thái đơn toàn cục đã là `COMPLETED_INBOUND`, nhưng có chuyến `INBOUND` `PENDING` tại HCM (`SD2921`/`SD2924`) và chưa có giao dịch nhập kho tương ứng. `OperationalLedgerService.hubStatusSql()` đã phân loại các chuyến chờ này thành `DRAFT`; báo cáo và tab kho vì thế lấy hai tập khác nhau.
- `DFT51-8863`: đơn `DRAFT` thuộc Hub Hưng Yên đã đóng (Hub 3), chỉ có Hub HCM làm điểm đến, không có chuyến. API kho HCM đưa đơn vào tab DRAFT do fallback trạng thái toàn cục, dù đơn không thuộc Hub HCM.
- Sau khi đồng bộ dữ liệu Production về localhost, dataset HCM có thêm các mã pending tương tự (`SD3484`/`SD3485`); kiểm tra các dòng cho thấy cùng lỗi phân loại, không phải lỗi riêng của 4 mã ban đầu.

### Thay đổi

- Chuyến inbound chưa nhận được phân loại `PENDING_INBOUND`, không phải `DRAFT`, trong trạng thái hiệu lực theo Hub.
- Tab/bộ đếm DRAFT Hub-scoped chỉ gồm đơn có Hub hiện tại hoặc Hub nguồn là Hub đang xem; đơn nháp thuộc Hub khác không lọt vào tab đích.
- Snapshot `Đơn nháp` chỉ lấy trạng thái draft tại Hub sở hữu và loại chuyến inbound đang chờ nhận.
- Sửa `scripts/railway-db-sync.mjs`: phân biệt cột PostgreSQL ARRAY với JSON/JSONB khi nạp dữ liệu; health check hỗ trợ HTTP localhost; log endpoint đích động để tránh nhầm localhost với Railway.

### Xác minh

- Đồng bộ cơ sở dữ liệu: Production → `127.0.0.1:15432`; backup local được tạo trước khi nạp. 22 bảng đối soát PASS, backend localhost HTTP 200. Không thay đổi schema.
- `frontend/e2e/task-179-warehouse-draft-report-parity.spec.ts`: PASS trên PostgreSQL local thật. Snapshot HCM sau đồng bộ có `calculatedAt` (ảnh hiển thị 18:51 16/12/2026); tập mã `Đơn nháp` snapshot khớp API live DRAFT; API `PENDING_INBOUND` có dữ liệu và không giao với tập DRAFT. Ảnh bằng chứng: `screenshot_01_local_verified.png` (panel báo cáo có tồn kho thực, không phải màn hình trống).
- Regression `frontend/e2e/119-regional-dispatch-report.spec.ts`: FAIL ở assertion yêu cầu HCM có đơn chưa xác định miền (`regions.na`), nhưng snapshot từ dữ liệu Production hiện có giá trị 0. Đây là giả định fixture dữ liệu cũ; không thay đổi nghiệp vụ để tạo dòng giả.
- Chưa chạy E2E Cloud Dev, chưa tạo PR, chưa merge/deploy.

## Release gate update — 2026-12-16

Final local E2E rerun: specs 119 and task-179 PASS (2/2); both auditors PASS 50/50 with zero auto-fails. Frontend production build passed in pre-push. Backend PR #135 and frontend PR #231 merged to Dev. Root PR, Railway deployment cutover, health check, and Cloud Dev E2E remain pending.

## Cloud release gate — PASS (2026-12-16)

Backend PR #135, frontend PR #231, and root PR #167 merged to Dev. Railway backend/frontend latest commits matched the expected Dev SHAs, reached `SUCCESS`, and were active after cutover. Backend health returned HTTP 200 and frontend returned HTTP 307. Cloud E2E specs 119 and task-179 both passed (2/2). Screenshot evidence is saved as `screenshot_02_cloud_verified.png`.

## Data reconciliation and corrected UI assertion

Dev HCM (`hubId=1`) snapshot at `2026-12-16T12:25:42.089Z`: five regional rows each reported zero draft orders/codes. The regional report API, warehouse DRAFT API, Dev PostgreSQL snapshot rows, source order/trip/ledger query, and rendered UI all reconciled to zero DRAFT rows. After loading, the UI displayed its empty state. The warehouse API separately exposed 26 pending inbound codes.

Review found the prior E2E counted the summary/loading table rows as if they were orders. Frontend PR #232 fixed the assertion to compare rendered order codes with the API and to validate the empty state. Corrected local and Cloud Dev E2E passed; specs 119 and task-179 passed 2/2 on Dev, auditor 50/50.

### Bổ sung phạm vi: loại chuyến luân chuyển khỏi Đơn hàng kho — 16/12/2026

- Ảnh bổ sung tại `/dashboard/warehouse/orders` của Polaris Hub - Hưng Yên cho thấy các đơn `NMT2612-0250`, `NMT2612-0247`, `NMT2612-0254`, `NMT2612-0249` mang nhãn **Chờ nhập kho**.
- Đối chiếu Production: cả bốn mã có stop `PENDING` tại Hub nhận trên chuyến `TRANSFER`; đây là dữ liệu của luồng luân chuyển đã bỏ khỏi màn hình kho.
- Yêu cầu cập nhật: API danh sách Đơn hàng kho phải loại các dòng đang chờ tại stop của chuyến `TRANSFER`; giữ các chuyến `INBOUND` thật ở trạng thái **Chờ nhập kho** và giữ đơn có tồn thực tế tại Hub.
- E2E local trên PostgreSQL thật xác nhận bốn mã tồn tại trong nguồn, vắng khỏi Hub 99 `ALL`/`PENDING_INBOUND`, và HCM vẫn có dữ liệu `PENDING_INBOUND`.
- [x] Local PostgreSQL E2E 1/1, backend build PASS, frontend production build PASS, E2E auditor 50/50.
- [x] Backend PR #138, frontend PR #234, root PR #170 đã merge Dev; Railway deployments `SUCCESS`, active, health backend 200/frontend 307.
- [ ] Cloud Dev exact-code E2E: test dừng vì bốn mã Production không có trong Dev; chưa xác nhận filter bằng các dòng đích trên Cloud Dev.
- [ ] User decision pending before any business-data synchronization into Cloud Dev.
- [ ] Draft task-only promotion PRs prepared; merge to `master` and Production GET/UI verification pending Dev data decision.
