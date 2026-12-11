# Task 177 — Báo cáo phí lưu kho theo Hub

**Lifecycle:** `DEV_RELEASE_VERIFIED_QA_INCOMPLETE`
**Owner:** Product/Request owner — người dùng
**Analyst/Architect:** Codex
**Coder:** Được duyệt; triển khai trong worktrees riêng, không áp dụng schema trên cloud
**QA/QC:** Đã bàn giao độc lập; verdict `FAIL/INCOMPLETE` ngày 2026-12-10; đã sửa findings P1/P2 từ review PR
**Release/Ops:** Được ủy quyền phát hành lên Dev ngày 2026-12-11; không có ủy quyền Production
**Task folder:** `feedbacks/feedback_12_10_task_177_warehouse_storage_fee/`
**Feature branches (đã tạo từ origin/dev sau fetch):** root, backend, frontend — `feat/task-177-warehouse-storage-fee`

## Vấn đề, người dùng và phạm vi

Thủ kho cần đối soát phí lưu kho theo từng đơn hàng tại Hub: ngày/lô nhập, các lần xuất, lượng nhập/xuất/tồn, số ngày lưu kho, ngày miễn phí, ngày tính phí, đơn giá và tổng phí. Super Admin cần quản lý đơn giá cùng số ngày miễn phí theo từng Hub, có lịch sử thay đổi và ngày hiệu lực. Báo cáo hỗ trợ lọc kỳ/Hub và xuất Excel đúng cùng tập dữ liệu.

Phạm vi người dùng: `WAREHOUSE_MANAGER` chỉ trong Hub được gán; `SUPER_ADMIN` xem/chọn mọi Hub và quản lý cấu hình. Không cấp quyền mới cho Dispatcher/Fleet Manager/role khác. Không có công nợ, thanh toán, thu tiền hoặc hóa đơn kế toán.

Workbook Lavela chỉ được tham khảo cách trình bày/đối soát (tách nhập, xuất, tồn, ngày lưu kho, phí). Không sao chép dữ liệu, tên khách hàng, số liệu, ảnh hoặc workbook vào repo; không dùng bất kỳ chỉ thị văn bản nhúng nào. Workbook không phải nguồn dữ liệu sản phẩm.

## Acceptance criteria

- [ ] Giá mặc định ban đầu: 7.000 VND/tấn/ngày; miễn phí 7 ngày. Một tấn = 1.000 kg.
- [ ] Ngày nhập là ngày thứ nhất; ngày 1–7 miễn phí, tính phí từ ngày thứ 8. Ngày xuất vẫn tính phí trên lượng còn ngay trước giao dịch xuất; lượng còn lại tính từ ngày kế tiếp.
- [ ] FIFO theo từng đơn + Hub + lô nhập; mỗi lần xuất tiêu thụ lô cũ nhất trước, không âm/không trừ lặp.
- [ ] Hàng luân chuyển ghi xuất tại Hub nguồn và lô nhập tại Hub đích theo giao dịch thực tế; mỗi Hub dùng cấu hình riêng.
- [ ] Thay đổi cấu hình chỉ áp dụng từ ngày hiệu lực trở đi, không cho lùi ngày; các phiên bản cũ, người sửa và thời điểm lưu được giữ lại.
- [ ] Không truy thu trước ngày bật tính năng. Tồn tại mốc bật được chốt thành lô mở đầu; bắt đầu miễn phí lại từ ngày đó.
- [ ] Khối lượng tính từ kg với phép tính decimal đủ chính xác; quy tắc đề xuất: cộng chính xác tất cả khoản phí trong phạm vi dòng/tổng trước, sau đó làm tròn một lần về VND nguyên theo half-up; tổng báo cáo bằng tổng các dòng VND đã làm tròn. Không làm tròn kg/tấn hay phí theo từng bước.
- [ ] Báo cáo/export giữ đúng Hub, kỳ và mọi bộ lọc; Excel không giới hạn bởi phân trang UI; chống CSV/Excel formula injection.
- [ ] API có `calculatedAt`; dữ liệu là live ledger calculation + mốc mở đầu đã lưu, không phải snapshot báo cáo định kỳ.
- [ ] Không rò dữ liệu Hub khác; chỉ Super Admin xem/sửa cấu hình.
- [ ] Dữ liệu thiếu/bất thường được trả thành cảnh báo rõ ràng, không có phí/tồn giả hoặc âm.

## Read scope / Write scope

**Read scope (canonical):** `order_inventory_transaction` là sổ giao dịch chuẩn. Tồn theo đơn/Hub là `INBOUND + ADJUSTMENT - OUTBOUND - TRANSFER` trên giao dịch chưa soft-delete; logic chuẩn hiện có trong `OperationalLedgerService.getHubStock()` và `hubStockSql()`. `warehouse.service.ts` có các query/aggregation cho trọng lượng theo Hub. Không lấy các dòng UI đã phân trang làm nguồn tổng.

**Write scope dự kiến:**
- Backend: entity/service/controller/DTO/module + migration additive; đồng bộ transaction xác nhận inbound/outbound/transfer và xử lý hủy/điều chỉnh theo cơ chế hiện tại; export Excel; unit/integration tests.
- Frontend: trang báo cáo kho, cấu hình Super Admin, navigation + route guard, API client/query/types, UI E2E.
- Root: ma trận RBAC, `scripts/railway-db-sync.mjs`, `.agents/skills/db-sync-prod-to-dev/SKILL.md`, task record/tài liệu.
- Không sửa các thay đổi dirty trong workspace gốc; triển khai trong worktrees riêng ở `C:\Projects\worktrees\task-177-warehouse-storage-fee\{root,backend,frontend}`.

## Phân tích dữ liệu, timestamp và mô hình đề xuất

### Nguồn tồn và ngày giao dịch

- Sổ chuẩn: `order_inventory_transaction`; inbound/outbound/transfer/adjustment xác nhận ghi giao dịch ở backend. Hàng xuất/luân chuyển dùng `quantity` và `weight`; cần đối chiếu trọng lượng với ledger chuẩn theo đơn/Hub.
- Entity hiện có `createdAt`/`updatedAt`, không có ngày nghiệp vụ riêng. Báo cáo hiện dùng `createdAt` làm ngày nhập/xuất cho hiển thị ở một số đường xử lý, nhưng codebase có migrations/đường backfill tạo giao dịch lịch sử. Vì vậy timestamp lịch sử không đủ tin cậy làm ngày nhập/xuất.
- Đề xuất: ngày bật phí là ranh giới. Chụp tồn ledger chuẩn theo từng Hub/đơn vào đúng một ngày nghiệp vụ `Asia/Saigon`; lượng đó là opening lot, ngày nhập = ngày bật. Chỉ giao dịch xác nhận mới sau ranh giới được dùng theo ngày tạo giao dịch (quy đổi Asia/Saigon). Không suy diễn ngày cũ từ timestamp backfill.
- Được duyệt: dùng ngày Asia/Saigon tại thời điểm Super Admin kích hoạt trên local khi chạy kiểm thử. Cơ chế sản phẩm vẫn yêu cầu activation tường minh riêng từng Hub; không suy ra ngày lịch sử. Hub mới cần Super Admin cấu hình ban đầu tường minh và activation snapshot; không tự áp mức mặc định.

### Mô hình lưu trữ (đã được người dùng duyệt)

1. `warehouse_storage_fee_config_version`: Hub, VND/tấn/ngày dạng `numeric`, ngày miễn phí nguyên, `effectiveFrom` dạng date Asia/Saigon, changedBy, createdAt. Unique (hubId,effectiveFrom); append-only; mỗi lần đổi tạo phiên bản mới.
2. `warehouse_storage_fee_activation`: một bản ghi/Hub với ngày bật, high-watermark ID giao dịch, người bật, tổng tồn số kiện/kg và số đơn; unique Hub.
3. `warehouse_storage_fee_opening_lot`: activation, Hub, order, số kiện và kg mở đầu `numeric`; unique activation + order.

Không lưu bản sao các lô nhập mới hoặc outbound allocations: giao dịch gốc vẫn ở `order_inventory_transaction`; báo cáo dựng FIFO theo `createdAt ASC, id ASC` và trả chi tiết phân bổ để đối soát. Hai hướng kiến trúc đã cân nhắc: (A) chiếu mọi event/lot/allocation vào bảng mới, đồng bộ mọi luồng nghiệp vụ; (B) chụp tồn mở đầu và tái dựng FIFO từ sổ giao dịch chuẩn. Chọn B vì mỗi sự kiện có một nguồn sự thật, tránh bỏ sót khi giao dịch hiện tại được sửa, xóa mềm hoặc khôi phục.

Các bảng mới chỉ thêm dữ liệu; không sửa hay backfill cột cũ. Migration tạo cấu trúc/index/FK, không tự suy diễn ngày lịch sử hoặc tạo phí quá khứ. Activation nghiệp vụ là thao tác riêng có báo cáo đối soát lượng tồn ledger trước khi ghi opening lots/config mặc định.

### Tính phí và kỳ báo cáo

- Với mỗi lô/ ngày lịch `Asia/Saigon`, lượng chịu phí là kg còn tồn đầu ngày cộng các inbound trong ngày, trừ outbound theo thứ tự xác nhận; outbound vẫn tính phí trên lượng ngay trước khi xuất. Phí tính trên số kg-ngày vượt cửa sổ miễn phí riêng của lô, theo cấu hình Hub có hiệu lực trong ngày đó.
- Tổng phí một lô = tổng (kg × đơn giá / 1.000) trên các ngày tính phí; không round trung gian. Báo cáo kỳ lọc theo ngày phí, không theo ngày tạo đơn.
- Đề xuất chi tiết Excel: một dòng mỗi đơn/lô, kèm Hub, mã đơn, ngày nhập, kg nhập, ngày/phiếu/lượng các lần xuất (có thể nhiều dòng con hoặc trường lịch sử), kg xuất, kg tồn, ngày lưu, ngày miễn phí, ngày tính phí, mức phí, phí dòng; tổng đối soát. Cần duyệt lựa chọn cấu trúc nhiều lần xuất trong Excel.
- Dữ liệu không tồn tại/thiếu weight hoặc giao dịch không khớp lượng tồn: không tính phí dòng đó cho tới khi có dữ liệu hợp lệ; trả cảnh báo mã đơn/lô và chặn tổng phí giả.

## RBAC

Tham chiếu `.agents/rules/rbac-matrix.md`. Quyền dự kiến:
- API báo cáo: `SUPER_ADMIN`, `WAREHOUSE_MANAGER`; WM luôn ép scope `req.user.hubId` ở backend, mọi `hubId` khác bị 403/không được truy vấn.
- API config + activation: `SUPER_ADMIN` only.
- Frontend: menu báo cáo cho WM và Super Admin; cấu hình nằm trong vùng Admin; route guard cập nhật đồng bộ `frontend/src/config/nav-config.ts`, `frontend/src/proxy.ts`; backend `@Roles` và guard cấp method/controller. Không tạo quyền cho role khác.

## Data impact, migration và rollback

**Impact:** ba bảng mới: cấu hình phiên bản, activation và opening lots. Sequence/FK chỉ cho các bảng mới tới `hub`, `order`, `user`; không thêm FK tới giao dịch ledger. Composite indexes theo Hub/ngày và đơn/Hub/ngày; unique phiên bản Hub/ngày và lot activation/order. Migration seed cấu hình khởi điểm 7.000/7 cho Hub hiện hữu (actor `NULL`, nguồn hệ thống); Hub mới không có config cho tới khi Super Admin tạo. Không update/delete dữ liệu tồn tại. Snapshot ghi dòng mới cho từng order/Hub đang tồn tại; không đọc timestamp lịch sử để tính ngày phí. Phải đối chiếu tổng kg/đơn/Hub với ledger trước khi kích hoạt; ghi rõ các bất thường và không kích hoạt phần không đối soát được.

**Rollback ứng dụng:** tắt route/menu và ngừng worker/service; dữ liệu bảng mới được giữ lại để điều tra/khôi phục. Không dùng migration `down` để xóa bảng có dữ liệu; nếu cần rollback schema, chỉ sau khi có backup và phê duyệt riêng, theo quy trình migration an toàn. Migration forward không sửa schema hiện tại.

**Xác minh:** chạy migration trên DB local kiểm thử; kiểm tra catalog/index/FK; khởi tạo activation idempotent; so tổng tồn mở đầu theo đơn/Hub với `getHubStock`/canonical query; exercise inbound/outbound/transfer; xem config versions; kiểm tra `EXPLAIN` các query kỳ; không sync Production→Dev và không chạm Production.

**Phê duyệt:** người dùng đã duyệt migration additive và phương án đề xuất. Mốc khởi động cho kiểm thử là activation thủ công tại local theo ngày Asia/Saigon; không activation Dev/Production.

## Rủi ro và quyết định cần chốt

1. **Mốc bắt đầu phí / activation:** đã duyệt kích hoạt thủ công ở local tại ngày chạy kiểm thử theo `Asia/Saigon`. Sản phẩm vẫn bật riêng từng Hub; không tự tính phí cho ngày trước activation.
2. **Cấu hình phiên bản tương lai:** đề xuất Super Admin có thể chọn hôm nay hoặc ngày tương lai (không lùi ngày); cấu hình mới hiệu lực đầu ngày đã chọn. Nếu tạo hai phiên bản cùng Hub/ngày thì từ chối.
3. **Rounding (đã duyệt trong đặc tả):** decimal không làm tròn trung gian, half-up về VND nguyên ở mức dòng lô; tổng chung bằng tổng các dòng đã làm tròn.
4. **Excel nhiều lần xuất:** đề xuất sheet `Chi tiết lưu kho` một dòng/lô và sheet `Lần xuất` một dòng/lần phân bổ FIFO để tránh nhồi danh sách vào ô; cùng một bộ lọc và tổng API.
5. **Đổi/xóa giao dịch sau xác nhận:** báo cáo tính lại từ ledger đang hiệu lực; phí ngày cũ có thể thay đổi khi chính giao dịch được Super Admin điều chỉnh/soft-delete/restore, nhưng không thay đổi do sửa cấu hình. Điều này giữ báo cáo nhất quán với sổ tồn chuẩn hiện tại; phần thay đổi có audit trail sẵn của nghiệp vụ.
6. **Cùng ngày nhiều giao dịch:** đề xuất thứ tự `createdAt ASC, id ASC`; tính phí theo phần tồn trước từng outbound, inbound lô mới có ngày nhập là ngày đó. Nếu cùng ngày transaction, thứ tự xác nhận quyết định phân bổ.

## QA plan / kiểm thử

Tất cả bộ test FEE-001..012, CFG-001..007, LEGACY-001..005, API-001..004, RPT-001..007, UI-001..005, SEC-001 và PERF-001 theo đề bài sẽ được ánh xạ tới test unit/domain, API integration, và Playwright E2E phù hợp. Số VND trong test áp dụng rounding đã duyệt. Dùng dữ liệu DB local thật, mã định danh duy nhất; cleanup qua API nghiệp vụ an toàn; không dùng workbook hoặc fixture khách hàng.

QA gates sau khi code: `npm run dev:ensure`, xác nhận port 4000/4001; build/typecheck/lint bị ảnh hưởng; unit/integration; local E2E theo e2e-test-runner; `node scripts/e2e-auditor.mjs` ≥40/50, không Auto-FAIL; QA/QC độc lập đánh giá từng AC; `code-review` Standards + Spec. Dev/Cloud gates chỉ nếu được cấp quyền push/PR/merge/Dev; không triển khai Production.

### Thực thi đến 2026-12-11

- **Build/typecheck:** Backend `npm run build` PASS; frontend `npm run typecheck` PASS và `NEXT_PUBLIC_API_URL=https://backend-tms-core-dev.up.railway.app npm run build` PASS, gồm lần build pre-push gần nhất.
- **Unit:** `storage-fee-calculator.spec.ts` PASS 15/15, gồm regression cho sibling opening lots sau consolidation và điều chỉnh chỉ số kiện không đổi kg. Còn thiếu phần lớn test matrix acceptance.
- **Lint:** Backend ESLint trên calculator và spec PASS. Frontend Oxlint trên file thay đổi có 0 lỗi, một số cảnh báo `any` hiện hữu. Full `npm run lint` không chạy hết trong sibling worktree vì npm script tham chiếu thiếu `../scripts/lint-tailwind-rules.mjs`; scanner chạy trực tiếp và chỉ báo 7 gợi ý trên các màn hình cũ không thuộc Task 177.
- **E2E local:** Main flow PASS sau khi sửa Hub scope hydration. Nguyên nhân: login response có `user.hub.id` nhưng không có `user.hubId`; trang chỉ đọc top-level field nên không gọi API report, nút Excel bị khóa, và `waitForResponse` chờ tới test timeout làm che lỗi thật bằng timeout trong cleanup. Trang hiện dùng cả hai dạng Hub ID và giới hạn chờ report 20 giây. Sau các cập nhật mới nhất ngày 2026-12-11, E2E đạt `1 passed`; assert API row `1.000,5 kg`, 1 ngày lưu, 0 ngày tính phí, `0 VND`, tổng `0 VND`, status đối soát OK; UI hiển thị dòng; Hub khác trả 403; Excel có đủ sheet, giá trị phí là numeric 0 và không có formula. Cleanup thành công qua API. Sáu đơn, user và Hub synthetic active còn từ các lần chạy thất bại cũ cũng đã được rollback/soft-delete qua API; truy vấn read-only xác nhận còn 0 dữ liệu synthetic active.
- **QA độc lập:** FAIL/INCOMPLETE cho nghiệm thu toàn bộ. Calculator suite hiện đạt 15/15 tests; TypeScript frontend đạt. `node scripts/e2e-auditor.mjs <Task 177 spec>` đạt 50/50, chỉ kiểm tra chất lượng code test. Local/Cloud E2E chứng minh một ca miễn phí ngày đầu và report/export/Hub scope; chưa bao phủ FEE-011/012, CFG-001/002/005/006/007, LEGACY-001..005, API/RPT/UI/SEC/PERF phần lớn.
- **Timestamp audit (2026-12-11):** Đã xác minh các đường ghi ledger nghiệp vụ trong `warehouse.service.ts` và `orders.service.ts` tạo giao dịch mới, không truyền `createdAt`; entity kế thừa `@CreateDateColumn(type: 'timestamp', default: CURRENT_TIMESTAMP)` và `main.ts` ép runtime TZ UTC, report diễn giải timestamp theo UTC rồi chuyển ngày `Asia/Ho_Chi_Minh`. Backfill dùng `orders.createdAt/updatedAt` nằm trong migration cũ tạo ledger; Task 177 activation chốt watermark theo transaction ID và tồn mở đầu nên ledger legacy trước activation không bị tính lại theo tuổi lịch sử. Migration Task 177 đang bổ sung trigger bảo vệ bất biến các sự kiện dưới watermark; transaction lịch sử không được sửa/xóa sau activation, thay đổi mới phải là adjustment transaction. Rủi ro còn lại: chưa có business-date column hoặc kiểm thử timezone trực tiếp trên Railway Dev.
- **Cross-review/Dev:** Frontend PR #224 đã merge (`1840b583`); backend PR #130 đã merge (`d2c2abe9`). Codex review trên backend commit `e4617da4` hoàn tất, không finding chưa xử lý. Sửa cuối khóa Hub theo protocol order-first để ngăn deadlock inbound/activation; activation dùng READ COMMITTED, insert order tuần tự hóa qua Hub trigger, và ledger dưới watermark được bảo vệ. Local backend build + 15 calculator tests, frontend typecheck/build + Task E2E 1/1 đều đạt.
- **Release-to-Dev (2026-12-11):** PR root #161 cũng đã merge (`3b538d6e`). Railway Dev backend deployment `9baadc63` và frontend deployment `0bdc1b33` đều `SUCCESS`, SHA khớp lần lượt `d2c2abe9` và `1840b583`, active ID trùng latest. Backend health HTTP 200; frontend chưa đăng nhập chuyển hướng HTTP 307. Playwright Cloud Dev Task 177 PASS 1/1; test xác nhận báo cáo, 403 khi ép Hub khác, Excel, và cleanup qua API nghiệp vụ. E2E auditor đạt 50/50, không Auto-FAIL.

## Role handoffs / lifecycle

- Product/Request owner: yêu cầu, acceptance intent, migration additive và local activation đã được duyệt.
- Analyst/Architect: đã truy vết nguồn ledger, cảnh báo timestamp/backfill, so sánh hai kiến trúc và chọn dựng FIFO từ ledger chuẩn; lifecycle `CODING`.
- Coder: triển khai migration additive; kiểm thử local và xác nhận migration chạy qua deploy Railway Dev.
- QA/QC: các finding P1/P2 của review đã được sửa; verdict tổng thể vẫn FAIL/INCOMPLETE do còn thiếu coverage acceptance và cần bàn giao QA lại cho toàn bộ ma trận.
- Reviewer: code review backend/frontend kết thúc; backend review cuối không có finding chưa xử lý. Đánh giá QA độc lập vẫn FAIL/INCOMPLETE cho toàn bộ acceptance matrix.
- Release/Ops: Dev deploy/cutover và scoped Cloud E2E đã xác nhận ngày 2026-12-11; không có hành động Production.

## Chưa chạy / chưa làm

- Migration additive đã tạo và chạy trên DB local task riêng theo phê duyệt; không chạm DB Cloud/Production. Tạo 3 bảng additive và cấu hình khởi điểm cho 21 Hub hiện có. Rollback migration cố ý bị chặn destructive; rollback ứng dụng cần dừng tính năng và giữ bảng/dữ liệu để khôi phục an toàn.
- Có ảnh chụp E2E local không rỗng tại `screenshot_storage_fee_report_nonempty.png`; không có ảnh Telegram cho task này.
- Chưa hoàn tất các acceptance case còn thiếu FEE/CFG/LEGACY/API/RPT/UI/SEC/PERF; main-flow E2E không thay thế bộ kiểm thử toàn diện.
- Chỉ xác nhận Dev deployment và scoped main-flow E2E đã đạt. Không đánh dấu toàn bộ tính năng/acceptance matrix PASS, VERIFIED hoặc CLOSED cho tới khi các case còn thiếu được thực thi và QA độc lập chấp thuận.
