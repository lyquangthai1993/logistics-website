# 📋 LOGISTICS TMS — BIÊN BẢN KIỂM TRA SOURCE BASE

> **Tài liệu sống**: File này được cập nhật mỗi khi có module/nghiệp vụ mới được triển khai.
> Dùng skill `codebase-auditor` để cập nhật tự động.

---

## 📌 Thông tin biên bản

| Trường | Giá trị |
|---|---|
| **Phiên bản** | v1.3.0 |
| **Ngày audit** | 2026-12-09 |
| **Người thực hiện** | Antigravity Multi-Agent Teamwork System |
| **Môi trường** | Development / Staging / Production (Railway Cloud Primary + Vercel/Render) |

---

## 🗂️ CHANGELOG PHIÊN BẢN

### v1.3.0 — 2026-12-09 (SUPER_ADMIN intervention MVP — localhost)
- ✅ Bổ sung route `/dashboard/admin/interventions` cho SUPER_ADMIN để tra cứu đơn hàng, dòng chuyến và giao dịch tồn kho, xem dữ liệu liên quan và audit trước/sau.
- ✅ Bổ sung API quản trị riêng cho xem trước, cập nhật đơn/chuyến/giao dịch, chuyển trạng thái theo luồng, force-set trạng thái, xóa mềm và khôi phục giao dịch.
- ✅ Thêm audit append-only trong transaction; activity log của luồng can thiệp đơn chỉ nhận nội dung tóm tắt. Migration đã chạy trên PostgreSQL devcopy cục bộ; chưa chạy trên Dev/Production.
- ℹ️ Frontend/backend build thành công; API localhost health 200. Chưa chạy E2E, chưa xác minh Cloud và chưa phát hành.

### v1.2.0 — 2026-12-03 (Hub Transit ETA Configuration)
- ✅ Super Admin quản lý thời gian vận chuyển theo cặp Hub có hướng qua `/dashboard/admin/hub-transit-routes` và API `GET/POST/PATCH /api/v1/hub-transit-routes`.
- ✅ Khi Hub nguồn xác nhận xuất chuyến, hệ thống chụp ngày dự kiến đến riêng trên từng `trip_stop`; tính theo ngày lịch liên tục, cuối tuần vẫn tính.
- ✅ Màn hình nhập kho của Hub nhận hiển thị ngày dự kiến cho chuyến đang chờ và tiếp tục giữ ngày nhận thực tế riêng sau khi xác nhận nhập.
- ✅ Migration `1789200000000-AddHubTransitRouteEta` đã chạy trên PostgreSQL local và có thể rollback; chưa áp dụng lên Dev/Production.
- ✅ Local verification: backend build, frontend typecheck, date arithmetic unit test, E2E HCM→Đà Nẵng D+1 / Hưng Yên D+2 và E2E auditor 43/50.

### v1.1.3 — 2026-11-26 (Configurable Warehouse Snapshot Schedule)
- ✅ Snapshot Tổng đơn theo Hub now persists a validated five-field cron expression, defaulting to `*/5 * * * *`.
- ✅ Super Admin cronjob detail UI provides friendly schedule controls for minute, hourly, daily, weekly, and monthly schedules and previews the generated cron expression.
- ℹ️ Migration `1789190000000` is defined for deployment and is not listed as executed until the target environment runs it.

### v1.1.2 — 2026-11-15 (Province Lookup Autocomplete)
- ✅ Bổ sung endpoint JWT-only `GET /api/v1/province-references` phục vụ tra cứu tỉnh/thành canonical và alias.
- ✅ Tích hợp gợi ý tỉnh/thành theo dữ liệu database vào bảng nhập kho và modal thêm đơn dùng chung cho inbound/outbound.
- ✅ Alias khớp được chuẩn hóa về tên canonical khi rời ô; giá trị không khớp vẫn được bảo toàn.
- ℹ️ Không thay đổi luồng khóa dữ liệu tỉnh/thành của đơn hàng outbound đã tồn tại.

### v1.1.1 — 2026-11-15 (Province Reference Library)
- ✅ Bổ sung entity và migration `province_reference` cho 63 địa danh canonical, chuẩn hóa alias và gộp Miền Tây vào Miền Nam.
- ✅ Bổ sung relational seed idempotent và cập nhật công cụ đồng bộ Railway Database.
- ℹ️ Chưa có API/CRUD/frontend; migration sẽ được áp dụng qua pipeline deployment.

### v1.1.2 — 2026-11-13 (Stored Inventory Region & HCM Report Scope)
- **Backend**: Recognize the inbound province value `LƯU KHO` as a first-class report region and include it in live/snapshot aggregation totals and detail payloads.
- **Frontend**: Add the `LƯU KHO` row below `MIỀN NAM` in the weight/volume charts, hide secondary report actions while preserving `Đồng bộ báo cáo`, and remove the direction suffix from the operational chart heading.
- **Hub scope**: The operational report now shows only the three level-1 hubs; Andromeda Hub - HCM is selected by default, while Magellan Hub - Đà Nẵng and Polaris Hub - Hưng Yên remain visible but disabled until activated.
- **Verification**: Backend build and region unit tests passed; frontend build and typecheck passed.

### v1.1.1 — 2026-11-12 (Regional Dispatch Date Series & Warehouse Status Parity)
- **Backend**: `GET /v1/admin/reports/regional-dispatch` accepts `fromDate`, `toDate`, and `hubId`, returns persisted daily series, and refreshes only today's live snapshot so future dates are not labeled with current inventory.
- **Snapshot data**: Regional snapshots record draft weight, volume, distinct order count, and the order codes counted for stored and draft buckets. Stored stock is evaluated from the hub inventory ledger; draft visibility follows the warehouse hub context and draft status bucket.
- **Frontend**: The regional dispatch view uses the shared report header date and hub filters, shows the daily series and the stored/draft order codes for the selected snapshot.
- **Verification**: Backend build, frontend typecheck, and regional dispatch Playwright E2E passed locally. The Railway endpoint returned 401 without an authenticated session. Migration `1789140000000` is defined for deployment; it is not listed as an executed migration.

### v1.1.0 — 2026-11-07 (Super Admin Operational Reports, Daily TRIP Tracker & Cronjob Administration)
- ✅ **Báo Cáo Kết Quả Hoạt Động Vận Hành Hub & Cronjob Chốt Sổ (`18:00 D-1 → 18:00 D`)**:
  - **Database & Migration (`1779200000000-CreateDailyHubOperationalReport`)**: Bổ sung 3 bảng `daily_hub_operational_report`, `cron_job_config`, `cron_job_execution_log` và cập nhật đồng bộ Zero-Lock DB Sync (`scripts/railway-db-sync.mjs` — 19 bảng).
  - **Backend (`AdminReportsService` & `AdminReportsController`)**: 6 endpoints dành riêng cho `SUPER_ADMIN` (`/v1/admin/reports/operational`, `/v1/admin/reports/operational/sync`, `/v1/admin/reports/operational/daily-trips`, `/v1/admin/reports/cronjobs`, `/v1/admin/reports/cronjobs/config`, `/v1/admin/reports/cronjobs/rerun`), tổng hợp chuyến xe theo đúng thời điểm xác nhận thực tế (`order_inventory_transaction.createdAt`) trong khung `18:00 ngày D-1 → 18:00 ngày D` (`GMT+7`).
  - **Frontend (`/dashboard/admin/reports`, `/dashboard/admin/reports/trips`, `/dashboard/admin/cronjobs`)**:
    - `/dashboard/admin/reports`: Kiến trúc Next.js **Parallel Routes** (`@daily_stats`, `@monthly_trends`, `@drilldown_table`) với 1 Bộ lọc Global duy nhất trên cùng, biểu đồ Slide 2 (CBM theo ngày) & Slide 3 (Xu hướng tháng SỐ KHỐI / SỐ TẤN), tích hợp Widget Theo dõi mã TRIP.
    - `/dashboard/admin/reports/trips`: Trang chuyên biệt theo dõi 1 ngày cụ thể có bao nhiêu xe nhập kho / xe xuất kho và danh sách vận đơn trong từng mã `TRIP`.
    - `/dashboard/admin/cronjobs`: Trang Quản trị Cronjob thuần túy (Cấu hình lịch chạy tự động, Chạy lại 1 ngày cụ thể, Nhật ký thực thi).
  - **Tài liệu kiến trúc**: [`docs/SUPER_ADMIN_OPERATIONAL_REPORTS_AND_CRONJOB.md`](file:///d:/Projects/logistics-website/docs/SUPER_ADMIN_OPERATIONAL_REPORTS_AND_CRONJOB.md).

### v1.0.0 — 2026-10-08 (Milestone Release — Production-Ready Logistics TMS)
- ✅ **Chuẩn Hóa & Hoàn Thiện Toàn Diện 7 Flow Nghiệp Vụ Vận Hành Cốt Lõi**:
  - **Flow 1: Khởi tạo & Quản lý đơn hàng (Orders)**: Sinh mã chuẩn Enterprise `{HUB}-{INITIALS}-{YYMM}-{SEQ}` từ DB sequence; hỗ trợ nhập mã vận đơn tự do với API check DB thời gian thực; quản lý kiện, kg, khối m³, chứng từ đi kèm No-SKU.
  - **Flow 2: Lập kế hoạch & Điều phối chuyến xe (Fleet & Dispatch)**: Điều phối đơn hàng `PENDING_FLEET`, gán xe & tài xế, tách chuyến (Split Shipment), cảnh báo thiếu xe `NO_VEHICLE` và xử lý cờ xe thuê ngoài 3PL.
  - **Flow 3: Vận hành Nhập kho & Kiểm đếm (Inbound & Tally)**: Bảng kế hoạch xe đến; kiểm đếm dỡ hàng thực tế (Tally Sheet) so khớp số kiện/kg/khối; ghi nhận hàng bất thường; bốc hàng dọc đường (Roadside Pickup); nhập kho độc lập decoupled; in tem mã vạch/Pallet.
  - **Flow 4: Vận hành Xuất kho & 3 Hình thức giao nhận (Outbound & Delivery Modes)**: Phân tầng triệt để 3 hình thức giao (`DIRECT_CUSTOMER`, `HUB_L1`, `XE_BO`); cách ly tuyệt đối hàng giao thẳng cho khách khỏi trạm trung chuyển dọc đường; bốc đơn lưu kho có sẵn lên chuyến xe transit qua modal 10 cột dữ liệu siêu gọn; in bảng kê vận chuyển Manifest.
  - **Flow 5: Quản lý Tồn kho & Sổ cái vận hành (Inventory Ledger)**: Quản lý theo Hub Scope và trạng thái thực tế (`LƯU KHO`, `DRAFT`); cách ly dữ liệu giữa các Hub; cơ chế Zero Stock Auto-Clear tự động loại bỏ nhãn `LƯU KHO` khi hàng đã xuất hết; lưu vết bất biến `OrderInventoryTransactionEntity`.
  - **Flow 6: Mạng lưới Hubs phân tầng & Phương tiện (Hubs & Fleet Network)**: Mô hình Hub 2 cấp (Hub Cấp 1 Regional Linehaul Hubs vs Hub Cấp 2 / Tuyến Xe Bo Feeder Stations); quản lý phương tiện gắn với Hub.
  - **Flow 7: Hệ thống thông báo đa kênh & Hạ tầng bảo mật (Security & Notifications)**: WebSocket Gateway thời gian thực; Resend & SMTP Email service; Token Manager với Proactive Silent Heartbeat đồng bộ 0ms qua BroadcastChannel; RBAC 3 lớp đồng bộ.
- ✅ **Chuẩn Hóa Giao Diện & Mật Độ Thao Tác (Compact Density System)**:
  - Thẻ card padding 4px (`p-1`), modal body `p-2`, khoảng cách khối 6-8px (`gap-1.5` / `gap-2`), bảng dữ liệu `text-[10px]`, hàng bảng cao ~26px.
  - Thanh hành động cố định chân modal/trang `sticky bottom-0`.
- ✅ **Chất Lượng Kỹ Thuật & Cổng Nghiệm Thu Độc Lập**:
  - Backend NestJS 11 build: `npm run build` đạt 0 lỗi (Code 0).
  - Frontend Next.js 16 typecheck & build: 33/33 routes compiled thành công.
  - Playwright E2E: Toàn bộ 37 test suites (`e2e/*.spec.ts`) PASSED 100%.
  - Render Backend Dev & Production: HTTP 200 OK (`/api/v1/health`), uptime > 57,000s & 81,000s.
  - Vercel Frontend Dev & Production: HTTP 307 (Route Guard OK), CDN phản hồi tức thì.
  - Ban hành tài liệu tổng quan nghiệp vụ [`docs/RELEASE_v1.0.0_BUSINESS_FLOWS.md`](file:///d:/Projects/logistics-website/docs/RELEASE_v1.0.0_BUSINESS_FLOWS.md).

### v0.10.0 — 2026-09-11
- ✅ **Tùy Biến Nhập Tự Do "Mã Vận Đơn" & Kiểm Tra Trùng Lặp Thời Gian Thực (DB + Table Grid)**:
  - **Backend API & Service**:
    - Thêm endpoint `GET /api/v1/orders/check-code?code=...` kiểm tra tồn tại mã đơn hàng trong DB theo chuẩn REST (đặt trước `:id` route, bảo vệ bởi JWT Guard).
    - Cập nhật `OrdersService.checkCodeExists(code)` thực hiện truy vấn case-insensitive trên bảng `order`.
    - Bổ sung trường `orderCode?: string` vào `QuickCreateInboundOrderDto`.
    - Cập nhật `WarehouseService.quickCreateInboundOrder()` và `WarehouseService.confirmInbound()`: Hỗ trợ mã vận đơn tùy biến từ khách hàng/kho, kiểm tra trùng lặp DB (ném lỗi `422 UnprocessableEntityException` nếu trùng mã) và giữ cơ chế tự sinh mã chuẩn nếu để trống.
  - **Frontend Table Grid & Dialogs**:
    - `WarehouseEditableGrid`: Chuẩn hóa tên cột thành **MÃ VẬN ĐƠN**, mở khóa `OrderCodeCell` cho phép nhập mã tự do, hỗ trợ dán clipboard/TSV từ Excel trực tiếp vào bảng kê, validate trùng lặp 2 lớp (local trên bảng kê + API check DB khi `onBlur`).
    - `WarehouseExcelImportModal`: Tự động nhận diện cột `mã vận đơn`/`tracking`/`waybill`/`code` từ file Excel, hiển thị preview và cảnh báo trùng lặp.
    - `OrderCreateDialog`: Tích hợp kiểm tra trùng lặp mã đơn/mã vận đơn với DB thời gian thực.
  - **Nâng Cấp Nghiệp Vụ Kho Bãi & Luân Chuyển Hub**:
    - Bổ sung bộ lọc khoảng thời gian `fromDate` và `toDate` cho các endpoints KPI thống kê kho và danh sách đơn hàng.
    - Triển khai logic tự động tạo chuyến luân chuyển giữa các Hub (Inter-hub Transfer Trip) khi xác nhận xuất kho Outbound.
  - **Triển Khai & Kiểm Chứng Độc Lập**:
    - Backend Unit Tests: 8/8 test cases PASSED (`orders-waybill-code.spec.ts`).
    - Backend Build: `npm run build` hoàn tất (Code 0).
    - Frontend Build: `npm run typecheck` 0 lỗi, `npm run build` biên dịch 33/33 routes thành công (Code 0).
    - Đồng bộ 3 Git repositories (`backend`, `frontend`, `root`) trên cả 2 nhánh `dev` và `master`.
    - Render Production (`srv-da1db0vqj5pc73cpakr0`) & Dev (`srv-da1ae1c9v7es73auqd40`) đạt trạng thái **`LIVE`**, Live Health Check trả về `200 OK`.
    - Chuẩn hóa tài liệu triển khai [`SERVICE_REGISTRY.md`](file:///d:/Projects/logistics-website/SERVICE_REGISTRY.md) và [`frontend/docs/deployment.md`](file:///d:/Projects/logistics-website/frontend/docs/deployment.md).

### v0.9.0 — 2026-08-21
- ✅ **Nâng Cấp Toàn Diện Cơ Chế Quản Lý Token & Session Frontend (TMS Enterprise)**:
  - **Khởi tạo Engine `TokenManager` (`src/lib/token-manager.ts`)**:
    - Tích hợp `BroadcastChannel('tms_auth_sync_channel')` + `window.onstorage` đảm bảo đồng bộ Token Rotation 0ms giữa tất cả các tab đang mở, triệt tiêu hoàn toàn race condition và false logout chéo giữa các tab.
    - Triển khai **Proactive Silent Heartbeat**: Tự động trích xuất `exp` từ JWT và lên lịch làm mới ngầm ở 75% thời hạn token (hoặc trước 25s) mà không chờ đến khi request bị lỗi 401.
    - Lắng nghe sự kiện `visibilitychange` & `window.onfocus` để tự động phục hồi session ngay khi tab thức giấc từ chế độ ngủ.
  - **Chuyển `useAuthStore` sang `localStorage`**:
    - Loại bỏ hoàn toàn `sessionStorage` giúp phiên đăng nhập tồn tại bền vững qua các tab mới, duplicate tabs và các lần mở lại trình duyệt.
  - **Cải Tiến Next.js Edge Proxy (`src/proxy.ts`)**:
    - Nâng cấp Edge Proxy theo cơ chế **Resilient**: Không bao giờ xóa `refreshToken` cookie khi backend chưa kịp phản hồi; chuẩn hóa fallback URL Production về `https://logistics-website-backend-1.onrender.com`.
- ℹ️ **Kiến Trúc Hạ Tầng Backend (Render)**:
  - Máy chủ Backend trên Render Free Tier được duy trì trạng thái **Warm 24/7** bằng cơ chế tự động ping `/api/v1/health` định kỳ qua **cron-job.org**, không bao giờ bị rơi vào trạng thái ngủ đông (cold-sleep).
- ✅ **Kiểm Chứng Độc Lập**:
  - `bun run typecheck` đạt 0 lỗi.
  - `bun test src/lib/__tests__/api-client.test.ts` đạt 3/3 PASS (100%).
  - `bun run build` biên dịch thành công 28/28 routes trên Next.js 16 (Turbopack).
  - Playwright E2E 70s Session Persistence test trên Vercel Live (`https://logistics-website-frontend-kappa.vercel.app`) đạt 100% PASS (0 logouts).

### v0.8.0 — 2026-08-20
- ✅ **Chuẩn Hóa Toàn Diện API Response Envelope & Global Exception Filter (NestJS Backend)**:
  - Triển khai `ResponseTransformInterceptor` (`src/common/interceptors/response-transform.interceptor.ts`) bọc toàn bộ phản hồi API theo chuẩn `ApiResponse<T>`: `{ statusCode, message, data, meta?, timestamp }`.
  - Triển khai `GlobalExceptionFilter` (`src/common/filters/global-exception.filter.ts`) bắt tất cả HTTP & runtime exceptions, chuẩn hóa payload lỗi thành `ApiErrorResponse`: `{ statusCode, message, errors, timestamp, path }`.
  - Chuẩn hóa factory `validationOptions.ts` trả về đầy đủ `statusCode`, `message` và cây validation errors chi tiết.
  - Ban hành tài liệu quy chuẩn [`docs/API_RESPONSE_STANDARD.md`](file:///d:/Projects/logistics-website/docs/API_RESPONSE_STANDARD.md).
- ✅ **Chuẩn Hóa Nhận Phản Hồi & Bắt Lỗi Tập Trung (Next.js Frontend)**:
  - Xây dựng module tiện ích [`frontend/src/lib/api-error.ts`](file:///d:/Projects/logistics-website/frontend/src/lib/api-error.ts) với `formatApiError(err, fallback)` và `showApiErrorToast(err, fallback)`.
  - Bóc tách tự động và chuẩn hóa 100% các API Service (`orders`, `fleet`, `hubs`, `trips`, `users`, `notifications`, `profile`, `auth`).
  - Toàn bộ các form mutations, dialogs, sheets và action buttons hiển thị lỗi tiếng Việt chi tiết từ cây validation errors của máy chủ.
- ✅ **Kiểm Chứng Độc Lập**:
  - `backend`: `npx tsc --noEmit` đạt 0 lỗi.
  - `frontend`: `npx tsc --noEmit` đạt 0 lỗi.
  - `frontend`: `npm run build` biên dịch thành công 28/28 routes với Turbopack.

### v0.7.0 — 2026-08-18
- ✅ **Chuẩn Hóa Toàn Diện Data Table & Pagination (7 Pages)**:
  - Tái cấu trúc toàn bộ 7 trang danh sách dữ liệu (`admin/hubs`, `fleet`, `orders`, `trips`, `users`, `warehouse`, `notifications`) theo kiến trúc chuẩn TanStack React Table v8 (`@tanstack/react-table`) + `@/components/ui/table/data-table` + `nuqs` URL search params sync (`page`, `perPage`, `search`, filters).
  - Chuẩn hóa điều khiển phân trang (`DataTablePagination` với selector [10, 20, 30, 40, 50], direct page navigation).
  - Chuẩn hóa UX con trỏ chuột (`cursor-pointer` trên mọi thành phần tương tác) và 100% tiếng Việt cho Toast UI notifications.
  - Bảo toàn 100% tính toàn vẹn nghiệp vụ, RBAC 3 lớp và các modal CRUD/actions.
- ✅ **Backend Resilience & Mail Simulation**:
  - Khắc phục triệt để lỗi Circular Dependency (`ReferenceError: Cannot access 'OrderEntity' before initialization`) bằng `Relation<T>` trong TypeORM Entities.
  - Bổ sung cờ cấu hình `MAIL_SIMULATE=true` trong Backend MailerService để giả lập gửi email an toàn trong môi trường Dev/E2E testing, tránh chạm trần quota của máy chủ SMTP.
- ✅ **Victory Audit Confirmation**:
  - Độc lập xác minh thành công 100% trên `npx tsc --noEmit` (0 lỗi), `npm run build` (28/28 routes compiled) và toàn bộ Playwright E2E test suites.

### v0.6.0 — 2026-08-18
- ✅ Backend Module `hubs`: Entity `HubEntity`, 7 endpoints (Tạo mới, danh sách lọc trạng thái, chi tiết, cập nhật, bật/tắt hoạt động, xóa mềm), phân quyền `SUPER_ADMIN` cho Write và mở GET cho tất cả authenticated roles.
- ✅ Chuẩn hóa quan hệ Bảng Xe: Thêm `hubId` (khóa ngoại `@ManyToOne`) vào `VehicleEntity` liên kết sang `HubEntity`, cập nhật `VehiclesService` nạp quan hệ `hub` tự động.
- ✅ TypeORM Migration `1786938700000-CreateHubTableAndRelateVehicle`: Tạo bảng `hub` với indexes và tạo foreign key `FK_vehicle_hub` trong bảng `vehicle`.
- ✅ Seed Data & Data Migration: Seed 5 Hubs mặc định (Hà Nội, Đà Nẵng, TP.HCM, Cần Thơ, Hải Phòng) và tự động ánh xạ dữ liệu xe hiện có sang `hubId` tương ứng.
- ✅ Phân quyền 3 lớp (RBAC Matrix v1.2):
  - Sidebar Menu: Thêm mục "Chi Nhánh Kho (Hubs)" (`/dashboard/admin/hubs`) cho `SUPER_ADMIN`.
  - Route Guard: Prefix `/dashboard/admin` bảo vệ cho `SUPER_ADMIN`.
  - API Guard: `@Roles(RoleEnum.SUPER_ADMIN)` cho các thao tác ghi của Hubs.
- ✅ Frontend Pages & UI:
  - `/dashboard/admin/hubs`: Trang Quản trị Chi Nhánh Kho với KPI cards, bảng dữ liệu, tìm kiếm/lọc, modal thêm/sửa, switch bật/tắt hoạt động, dialog xác nhận xóa mềm an toàn.
  - `/dashboard/fleet`: Nâng cấp form thêm/sửa xe dùng Select dropdown chọn Hub trực thuộc từ API, hiển thị tên Hub và thành phố trong bảng xe.

### v0.5.0 — 2026-08-17
- ✅ Backend Module `orders`: Entity `Order`, 7 endpoints (Tạo mới, danh sách lọc tuyến/trạng thái, chi tiết, cập nhật, submit lên Fleet, báo hết xe, xóa), bắt buộc `externalNote` khi yêu cầu xe ngoài
- ✅ Backend Module `trips`: Entity `Trip`, 6 endpoints (Gán xe đơn lẻ, chia chuyến Split Shipment, danh sách lọc hub/trạng thái, xác nhận chuyến Trip, cập nhật, xóa)
- ✅ TypeORM Migrations: `1786938300000-CreateOrderAndTripTables` & `1786938400000-AddExternalNoteToOrder` đã chạy trên database
- ✅ Backend Realtime & Mail: Tự động gửi In-app Notifications và Email (`trip-confirmed.hbs`) đến các bên liên quan khi Fleet Manager xác nhận chuyến xe
- ✅ Frontend Pages:
  - `/dashboard/orders`: Lập lệnh điều vận, nhập mô tả/ghi chú đa dòng (`Textarea`), modal yêu cầu xe ngoài bắt buộc ghi nhận lý do, gửi lệnh lên Đội xe
  - `/dashboard/orders/[id]`: Trang chi tiết đơn hàng trực quan
  - `/dashboard/trips`: Bảng điều phối chuyến xe, đồng hồ đo tải trọng trọng lượng/thể tích, chia đơn đa chuyến (Split shipment), xác nhận chuyến xe
  - `/dashboard/warehouse`: Inbound Hub & Kho Tiếp Nhận lọc chuyến xe theo hub đến
- ✅ Frontend Navigation: Cập nhật `nav-config.ts` gắn badge và phân quyền menu theo vai trò DISPATCHER, FLEET_MANAGER, WAREHOUSE_MANAGER
- ✅ E2E Testing & User Manual:
  - `frontend/e2e/06-order-dispatch-workflow.spec.ts`: Kiểm thử toàn trình liên tục qua 3 vai trò thành công 100%
  - `frontend/e2e/07-capture-user-guide-screenshots.spec.ts`: Tự động chụp 13 ảnh HD theo luồng thao tác thực tế
  - `docs/user-guide/USER_MANUAL_HUONG_DAN_SU_DUNG.md`: Tài liệu hướng dẫn sử dụng chi tiết có hình ảnh minh họa

### v0.4.1 — 2026-08-17
- ✅ Backend: Thêm cột `username` (`UNIQUE`, `INDEX`) vào bảng `user` qua TypeORM Migration `1786938500000-AddUsernameToUser`
- ✅ Backend Auth & Users: Cập nhật `AuthService.validateLogin` & `UserRepository` cho phép đăng nhập linh hoạt bằng cả **Email** hoặc **Username**
- ✅ Backend Seed Data: Cập nhật `UserSeedService` sang dạng email số `lyquangthai1993+<x>@gmail.com` (`lyquangthai1993+1@gmail.com`..`+4`) cùng `username` tương ứng cho 4 vai trò
- ✅ Frontend: Cập nhật `LoginForm` nhận Email hoặc Username (input text, autocomplete `username`), cập nhật bảng Demo Accounts hiển thị & copy linh hoạt cả username lẫn email
- ✅ Testing: Cập nhật `TEST_USERS` trong E2E test suite và sửa lỗi mock testing cho `MailService`

### v0.4.0 — 2026-08-17
- ✅ Backend: Module `notifications` (Entity `Notification`, DB Table `notification`, REST API 5 endpoints: Tạo mới, danh sách phân trang, đếm chưa đọc, đánh dấu đọc 1/tất cả)
- ✅ Realtime WebSocket: `NotificationsGateway` (Socket.IO namespace `notifications`, JWT handshake auth, per-user room routing `user:${userId}`, push event `notification:new`)
- ✅ Migration: `1786938200000-CreateNotificationTable` (Tạo bảng `notification` + composite indexes `IDX_notification_userId`, `IDX_notification_userId_isRead`)
- ✅ Frontend Realtime: Hook `useNotificationSocket` kết nối Socket.IO qua JWT auth, tự động invalidate TanStack Query cache & hiển thị toast Sonner
- ✅ Frontend API Layer: Bộ hooks TanStack Query v5 (`useNotificationsQuery`, `useUnreadCountQuery`, `useMarkAsReadMutation`, `useMarkAllAsReadMutation`)
- ✅ Component: `NotificationCenter` (badge realtime + dropdown danh sách) & `NotificationsPage`
- ✅ Skills & Rules: Bổ sung bộ agent skills chuyên sâu (BullMQ/Redis, JWT/RBAC, TanStack Query, Zustand, Shadcn UI, Security rules, Codebase Auditor)

### v0.3.1 — 2026-08-17
- ✅ Backend: Mở rộng module `mail` thêm REST endpoints (`/api/v1/mail/send/dispatcher`, `fleet`, `warehouse`, `generic`) bảo mật RBAC với DTO validation & Swagger
- ✅ Handlebars templates: Bổ sung 4 mẫu email thông báo chuyên biệt cho Dispatcher, Fleet Manager, Warehouse Manager và Generic alert
- ✅ Development Fallback: Cấu hình `MailerService` tự động chuyển sang chế độ Dev Simulation khi mất kết nối SMTP, tránh lỗi HTTP 500 khi dev local
- ✅ Unit tests: Bổ sung `mail.controller.spec.ts` và `mail.service.spec.ts`
- ✅ Kiến trúc & Workflow: Tạo `docs/order-dispatch-workflow-plan.md` thiết kế chi tiết quy trình Order & Dispatch Management (Phân công xe, Split shipment, Inbound warehouse board)
- ✅ Agent Skills: Đăng ký skill `codebase-auditor` tự động rà soát và cập nhật biên bản kiểm tra source base

### v0.3.0 — 2026-08-17
- ✅ Hoàn thiện module `vehicles` + `drivers` (Fleet Management)
- ✅ Migration `CreateFleetTables` đã chạy trên production DB
- ✅ Frontend: `/dashboard/fleet` page (CRUD xe & tài xế)
- ✅ Middleware RBAC mở rộng: thêm guard cho `/dashboard/orders`, `/dashboard/trips`, `/dashboard/warehouse`
- ✅ File upload: thêm audit columns (`createdAt`, `updatedAt`, `deletedAt`, `createdBy`) vào bảng `file`
- ✅ Role entity mở rộng: thêm `displayName`, `description`
- ✅ Deploy: Backend → Render, Frontend → Vercel

### v0.2.0 — (trước 2026-08-17)
- ✅ Khởi tạo full authentication flow (JWT + Refresh Token + Cookie)
- ✅ Social login: Google, Facebook, Apple
- ✅ Module `users` CRUD (SUPER_ADMIN)
- ✅ Module `files` upload (Local/S3/S3-Presigned)
- ✅ Module `session` quản lý phiên đăng nhập
- ✅ Module `mail` / `mailer` (Nodemailer + Handlebars templates)
- ✅ Frontend: Dashboard overview, Product, Users, Kanban, Chat, AI Chat, Notifications, Profile
- ✅ DB Seeds: 4 roles, 2 statuses, admin user, mẫu vehicles & drivers

### v0.1.0 — (khởi tạo project)
- ✅ NestJS boilerplate + TypeORM + PostgreSQL (Neon Cloud)
- ✅ Next.js App Router + Tailwind CSS v4 + TanStack Query v5 + Zustand v5
- ✅ RBAC 4 vai trò: `SUPER_ADMIN`, `DISPATCHER`, `FLEET_MANAGER`, `WAREHOUSE_MANAGER`
- ✅ Migration khởi tạo: bảng `role`, `status`, `file`, `user`, `session`

---

## 🏗️ KIẾN TRÚC HỆ THỐNG

| Layer | Stack |
|---|---|
| **Backend** | NestJS 11, TypeORM, PostgreSQL (Neon), Custom JWT, Socket.IO WebSockets, Swagger, Nodemailer |
| **Frontend** | Next.js 16.2, React 19, Tailwind CSS v4, TanStack Query v5, Zustand v5, Socket.IO Client |
| **Auth** | JWT Access + Refresh Token (HTTP-only cookie), Middleware RBAC 2 lớp |
| **Deploy** | Frontend → Vercel, Backend → Render |
| **Monitoring** | Sentry (Frontend) |

---

## 🔐 HỆ THỐNG PHÂN QUYỀN (RBAC)

| ID | Role | Mô tả nghiệp vụ |
|---|---|---|
| 1 | `SUPER_ADMIN` | Toàn quyền hệ thống |
| 2 | `DISPATCHER` | Tiếp nhận đơn, gom hàng, lập chuyến xe |
| 3 | `FLEET_MANAGER` | Quản lý xe, tài xế, phê duyệt chuyến |
| 4 | `WAREHOUSE_MANAGER` | Xác nhận Inbound/Outbound tại hub |

### Route Guard Map (Frontend Middleware):
| Route | Roles |
|---|---|
| `/dashboard/admin` | `SUPER_ADMIN` |
| `/dashboard/orders` | `SUPER_ADMIN`, `DISPATCHER` |
| `/dashboard/trips` | `SUPER_ADMIN`, `DISPATCHER`, `FLEET_MANAGER` |
| `/dashboard/fleet` | `SUPER_ADMIN`, `FLEET_MANAGER` |
| `/dashboard/warehouse` | `SUPER_ADMIN`, `WAREHOUSE_MANAGER` |

---

## 🟦 BACKEND — MODULES & DB TABLES

### ✅ Modules đã có

| Module | DB Table | Endpoints | Roles |
|---|---|---|---|
| `hubs` | `hub` | 7 endpoints (Tạo mới, danh sách, chi tiết, cập nhật, bật/tắt hoạt động, xóa mềm) | `SUPER_ADMIN` (Write), All (Read) |
| `hub-transit-routes` | `hub_transit_route_config`, ETA snapshot on `trip_stop` | `GET/POST /api/v1/hub-transit-routes`, `PATCH /:id`; snapshots ETA on confirmed outbound | `SUPER_ADMIN` (Manage), Hub-scoped receiving users (ETA Read) |
| `orders` | `order` | 7 endpoints (Tạo mới, danh sách, chi tiết, cập nhật, gửi Fleet, báo hết xe, xóa) | `SUPER_ADMIN`, `DISPATCHER`, `FLEET_MANAGER` |
| `admin-interventions` (trong `orders`) | `super_admin_intervention_audit` | Tra cứu/chi tiết/preview; cập nhật đơn, dòng chuyến, giao dịch; chuyển/force trạng thái; xóa mềm/khôi phục | `SUPER_ADMIN` |
| `trips` | `trip` | 6 endpoints (Gán xe, chia chuyến split, danh sách, chi tiết, cập nhật, xác nhận, xóa) | `SUPER_ADMIN`, `FLEET_MANAGER`, `DISPATCHER` |
| `auth` | `session` | 10 endpoints (login, register, confirm, forgot/reset, me, refresh, logout) | All |
| `auth-google/facebook/apple` | — | 3 endpoints social login | Public |
| `users` | `user` | CRUD + Pagination | `SUPER_ADMIN` |
| `vehicles` | `vehicle` | CRUD full (có FK `hubId` sang `hub`) | `SUPER_ADMIN`, `FLEET_MANAGER` |
| `drivers` | `driver` | CRUD full | `SUPER_ADMIN`, `FLEET_MANAGER` |
| `notifications` | `notification` | 5 endpoints (CRUD, unread count, mark read) + WebSocket Gateway (`/notifications`) | JWT required (All roles) |
| `files` | `file` | Upload (Local/S3/Presigned) + Serve | JWT required |
| `session` | `session` | Internal (auth only) | — |
| `roles` | `role` | DB Seed only | — |
| `statuses` | `status` | DB Seed only | — |
| `province-reference` | `province_reference` | `GET /api/v1/province-references` + DB Seed | JWT (All roles) |
| `mail`/`mailer` | — | 4 REST endpoints (`/api/v1/mail/send/*`) | `SUPER_ADMIN`, `DISPATCHER`, `FLEET_MANAGER`, `WAREHOUSE_MANAGER` |
| `home` | — | `GET /` app info | Public |

### 📊 Migrations đã chạy (theo thứ tự)

| # | Tên Migration | Nội dung |
|---|---|---|
| 1 | `1715028537217-CreateUser` | Tạo bảng `role`, `status`, `file`, `user`, `session` |
| 2 | `1753407715000-AddRoleDescriptionAndDisplayName` | Thêm `displayName`, `description` vào `role` |
| 3 | `1753410000000-AddAuditColumnsToFile` | Thêm audit columns + `createdBy` vào `file` |
| 4 | `1786938138008-CreateFleetTables` | Tạo bảng `vehicle` và `driver` |
| 5 | `1786938200000-CreateNotificationTable` | Tạo bảng `notification` + indexes trên `userId` và `(userId, isRead)` |
| 6 | `1786938300000-CreateOrderAndTripTables` | Tạo bảng `order` và `trip` + foreign keys và composite indexes |
| 7 | `1786938400000-AddExternalNoteToOrder` | Thêm cột `externalNote` (text) vào bảng `order` |
| 8 | `1786938500000-AddUsernameToUser` | Thêm cột `username` (varchar unique) vào bảng `user` |
| 9 | `1786938600000-AddTotalQuantityToOrder` | Thêm cột `totalQuantity` vào bảng `order` |
| 10 | `1786938700000-CreateHubTableAndRelateVehicle` | Tạo bảng `hub` và thêm khóa ngoại `hubId` vào bảng `vehicle` |
| 11 | `1789200000000-AddHubTransitRouteEta` | Tạo cấu hình ngày vận chuyển theo cặp Hub và cột ETA trên `trip_stop`; đã áp dụng tại local PostgreSQL, chưa chạy trên Dev/Production |
| 12 | `1796824017780-CreateSuperAdminInterventionAudit` | Bảng audit append-only cho can thiệp SUPER_ADMIN; đã áp dụng trên PostgreSQL devcopy cục bộ, chưa chạy trên Dev/Production |

### 🔑 Enums đang dùng

```typescript
RoleEnum:                   SUPER_ADMIN=1, DISPATCHER=2, FLEET_MANAGER=3, WAREHOUSE_MANAGER=4
StatusEnum:                 active=1, inactive=2
OrderStatus:                'DRAFT' | 'PENDING_FLEET' | 'ASSIGNED' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED' | 'NO_VEHICLE'
TripStatus:                 'PENDING' | 'CONFIRMED' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED'
VehicleStatus:              'AVAILABLE' | 'IN_USE' | 'MAINTENANCE'
DriverStatus:               'AVAILABLE' | 'ON_TRIP' | 'OFF_DUTY'
FileDriver:                 LOCAL | S3 | S3_PRESIGNED
AuthProvider:               email | google | facebook | apple
NotificationType:           'WAREHOUSE' | 'FLEET' | 'DISPATCHER' | 'GENERIC'
DispatcherNotificationType: 'NEW_ORDER' | 'ORDER_CANCELLED' | 'VEHICLE_ASSIGNED' | 'DELAY_ALERT'
FleetNotificationType:      'TRIP_ASSIGNED' | 'VEHICLE_MAINTENANCE' | 'OVERLOAD_ALERT' | 'DRIVER_STATUS_CHANGE'
WarehouseNotificationType:  'INBOUND_SHIPMENT' | 'OUTBOUND_SHIPMENT' | 'INVENTORY_ALERT' | 'CAPACITY_WARNING'
```

---

## 🟩 FRONTEND — PAGES & FEATURES

### ✅ Pages / Routes đã có

| Route | Mô tả | RBAC |
|---|---|---|
| `/auth/sign-in` | Đăng nhập (Quick Fill 4 vai trò + Email/Username) | Public |
| `/dashboard/overview` | KPI Dashboard (Area/Bar/Pie chart) | All |
| `/dashboard/orders` | Lập Lệnh Điều Vận (CRUD, textarea, xe ngoài) | `SUPER_ADMIN`, `DISPATCHER` |
| `/dashboard/orders/[id]` | Chi tiết Đơn Hàng Điều Vận | `SUPER_ADMIN`, `DISPATCHER` |
| `/dashboard/trips` | Phân Công Xe & Chia Chuyến Vận Tải | `SUPER_ADMIN`, `DISPATCHER`, `FLEET_MANAGER` |
| `/dashboard/warehouse` | Inbound Hub & Kho Tiếp Nhận | `SUPER_ADMIN`, `WAREHOUSE_MANAGER` |
| `/dashboard/admin/hub-transit-routes` | Super Admin cấu hình số ngày vận chuyển giữa các Hub; ngày dự kiến hiển thị trên danh sách nhập kho của Hub nhận | `SUPER_ADMIN` |
| `/dashboard/admin/interventions` | Tra cứu và can thiệp từng đơn hàng, dòng chuyến hoặc giao dịch tồn kho; preview, lý do bắt buộc, audit trước/sau | `SUPER_ADMIN` |
| `/dashboard/fleet` | Quản lý Xe & Tài xế (CRUD) | `SUPER_ADMIN`, `FLEET_MANAGER` |
| `/dashboard/product` | Danh sách hàng hoá (TanStack Table) | All |
| `/dashboard/product/[id]` | Chi tiết/form hàng hoá | All |
| `/dashboard/users` | Quản trị người dùng | `SUPER_ADMIN` |
| `/dashboard/kanban` | Kanban Board (kéo thả dnd-kit) | All |
| `/dashboard/chat` | Chat nội bộ | All |
| `/dashboard/ai-chat` | AI Assistant | All |
| `/dashboard/notifications` | Trung tâm thông báo (Realtime WebSocket + REST) | All |
| `/dashboard/profile` | Hồ sơ cá nhân | All |
| `/dashboard/forms/*` | Showcase forms (basic, multi-step, sheet, advanced) | All |

### 📦 Zustand Stores

| Store | Persist | Nội dung |
|---|---|---|
| `useAuthStore` | `localStorage` | user, tokens, isAuthenticated, hasRole() |
| `useChatStore` | In-memory | conversations, draft, selectedConversationId |
| `useTaskStore` | In-memory | Kanban columns |
| `useNotificationStore` | In-memory | notifications, unreadCount |

### 🔌 API Layer

- **Axios client** (`src/lib/api-client.ts`): Auto refresh token (queue + retry on 401)
- **Orders API** (`src/features/orders/api.ts`): getOrders, getOrderById, createOrder, updateOrder, submitOrder, markNoVehicle, deleteOrder
- **Trips API** (`src/features/trips/api.ts`): getTrips, getTripById, createTrip, createSplitTrips, updateTrip, confirmTrip, deleteTrip
- **Notifications API & Socket**: `useNotificationSocket` (Socket.IO client), `useNotificationsQuery`, `useUnreadCountQuery`, `useMarkAsReadMutation`, `useMarkAllAsReadMutation`
- **Fleet API**: getVehicles, createVehicle, updateVehicle, deleteVehicle, getDrivers, ...
- **Products API**: query options, mutations (create/update/delete + invalidate)
- **Users API**: query options, mutations (create/update/delete + invalidate)

---

## 🔴 NGHIỆP VỤ CHƯA TRIỂN KHAI

| # | Nghiệp vụ | Backend | Frontend | Priority |
|---|---|---|---|---|
| 1 | **Cargo/Goods** — Quản lý danh mục hàng hóa TMS chi tiết | ❌ Chưa có | Partial (Product mock) | 🟡 Trung bình |
| 2 | **Reports & Analytics** — Báo cáo thống kê hiệu suất đội xe và kho | ❌ Chưa có | ❌ Chưa có | 🟢 Thấp |
| 3 | **Driver Mobile App / PWA** — Ứng dụng dành riêng cho tài xế nhận chuyến | ❌ Chưa có | ❌ Chưa có | 🟢 Thấp |

---

## 📐 CHUẨN BỊ CHO NGHIỆP VỤ MỚI

### Checklist khi thêm module backend mới:
- [ ] Tạo Entity + Migration (KHÔNG dùng synchronize)
- [ ] Tạo DTOs (Create, Update, Query, Response)
- [ ] Tạo Controller + Service + Module
- [ ] Gắn `@Roles()` + `AuthGuard('jwt')` + `RolesGuard`
- [ ] Đăng ký module trong `AppModule`
- [ ] Swagger tag + `@ApiBearerAuth()`
- [ ] Cập nhật file này (CODEBASE_AUDIT.md)

### Checklist khi thêm page frontend mới:
- [ ] Tạo `src/app/dashboard/<feature>/page.tsx`
- [ ] Thêm nav item vào `nav-config.ts` với `access.role`
- [ ] Tạo feature folder `src/features/<feature>/`
- [ ] Tạo API hooks (queryOptions + mutations)
- [ ] Cập nhật middleware `roleRouteMap` nếu cần phân quyền mới
- [ ] Cập nhật file này (CODEBASE_AUDIT.md)

