# Hướng dẫn kiểm thử: “Mới hoàn toàn” giao tới nhiều Hub

## Mục tiêu

Kiểm chứng yêu cầu dựa trên chuyến SD2793 trên Railway Cloud Dev: thủ kho HCM tạo hàng bằng tab **Mới hoàn toàn**, các dòng hàng giao đến cả Hưng Yên và Đà Nẵng. Kịch bản không mở tab **Luân chuyển nội bộ** ở màn hình tạo đơn nhập. Sau khi lập chuyến có hàng dự kiến đến hai kho, thủ kho từng kho nhận kiểm đếm, bốc thêm một đơn dọc đường, xác nhận nhập và kiểm tra trạng thái lưu kho.

## Kết quả Cloud Dev

- Ngày kiểm thử: **08/12/2026**.
- HCM tạo phiếu từ [màn hình Nhập kho trên Cloud Dev](https://frontend-tms-core-dev.up.railway.app/dashboard/warehouse/inbound), bằng tài khoản `USER_WAREHOUSE_HCM`.
- SD2793 được dùng làm mẫu để hiểu chuyến dự kiến; không chỉnh sửa SD2793.
- Phiếu nhập “Mới hoàn toàn”: **6 dòng**, 3 dòng giao Polaris Hub - Hưng Yên và 3 dòng giao Magellan Hub - Đà Nẵng, mỗi dòng 2 kiện.
- Phiếu nhập thử Cloud Dev: **SD2859**. Chuyến xuất trung chuyển nhiều Hub: **SD2860**. Lượt local gần nhất dùng **SD3270** và **SD3271**.
- Tài khoản nhận Cloud: Hưng Yên `warehouse_hyn_new` (Hub ID 99), Đà Nẵng `USER_WAREHOUSE_DAD` (Hub ID 2).
- Mỗi thủ kho nhận thấy chuyến trên bảng nhập chuyến ở trạng thái **Dự kiến**, chỉ thấy 3 dòng được phân đến Hub của mình, rồi thêm một đơn bốc dọc đường.
- Mỗi phiếu nhập Hub có đúng **4 dòng**: 3 dòng gốc đến Hub đó và 1 dòng bốc thêm. Không có dòng dành cho Hub kia.
- Hai đơn bốc dọc đường đều xuất hiện trong kho đích với trạng thái **Lưu kho** (`COMPLETED_INBOUND`).
- Local Playwright sau sửa cleanup: **1/1 PASS** (~26 giây), phiếu `SD3270`, chuyến xuất hai Hub `SD3271`. Cloud Dev Playwright sau merge: **1/1 PASS** (~38,5 giây), phiếu `SD2859`, chuyến xuất hai Hub `SD2860`.
- Trước Cloud E2E sau merge, frontend Railway Dev `SUCCESS`, SHA `924bd4917ef26cd2b07334d00af56cc5f717e148`, trùng `origin/dev` và deployment active. Backend vẫn `SUCCESS`, SHA `b34dba7ce5eff89db6628f4a3ff5ed43f713ce40`. Health backend HTTP 200, frontend HTTP 307.
- Kịch bản dùng giao diện thật để tạo phiếu “Mới hoàn toàn”, kiểm đếm chuyến dự kiến, bốc thêm và xác nhận nhận hàng. Tạo/dispatch chuyến xuất nhiều Hub được chuẩn bị qua API để tạo đúng dữ liệu tích hợp, sau đó manifest và phiếu nhận được đối soát qua API.
- E2E cleanup hoàn tất không báo lỗi sau khi rollback hai chuyến/phiếu và xóa các đơn kiểm thử. Mã chuyến SD2793 không bị sửa.

## Các thao tác đã chạy

1. Đăng nhập tài khoản thủ kho HCM; mở **Kho hàng → Nhập kho → Tạo đơn nhập mới**.
2. Chọn **Mới hoàn toàn**. Không chọn **Luân chuyển nội bộ**.
3. Tạo sáu dòng riêng biệt, điền hàng hóa, số kiện, khối lượng/thể tích và địa điểm giao; ba dòng đến Hưng Yên, ba dòng đến Đà Nẵng.
4. Rà lại điểm giao trên từng dòng và xác nhận phiếu nhập. Đối chiếu đủ sáu mã hàng.
5. Lập và dispatch chuyến xuất nhiều Hub từ sáu đơn; kiểm tra manifest có đúng ba dòng cho mỗi Hub.
6. Đăng nhập `warehouse_hyn_new`, mở bảng nhập chuyến; chọn chuyến dự kiến và kiểm đếm ba dòng đến Hưng Yên.
7. Dùng **Bốc thêm đơn dọc đường về Hub**, nhập một đơn mới, xác nhận bốc thêm; xác nhận phiếu nhận có ba dòng gốc của Hưng Yên cộng đơn bốc thêm, không có dòng Đà Nẵng.
8. Xác nhận nhập kho Hưng Yên; tìm đơn bốc thêm trong kho và xác nhận trạng thái **Lưu kho**.
9. Lặp lại bước 6–8 với thủ kho Đà Nẵng. Phiếu nhận Đà Nẵng chỉ gồm ba dòng gốc Đà Nẵng và đơn bốc thêm của Đà Nẵng.
10. Đối chiếu manifest cuối và trạng thái của cả hai đơn bốc thêm; sau đó rollback, dọn dữ liệu test và kiểm tra SD2793 không đổi.

## Ảnh Cloud Dev theo từng thao tác

### HCM: tạo phiếu “Mới hoàn toàn”

| Bước | Bằng chứng |
|---|---|
| Mở luồng “Mới hoàn toàn” | ![Mở tab Mới hoàn toàn tại HCM](./screenshots/cloud-dev-new-intake-multi-destination/01-hcm-mo-tab-moi-hoan-toan-6-dong.png) |
| Sáu dòng giao đến hai Hub | ![Sáu dòng giao Hưng Yên và Đà Nẵng](./screenshots/cloud-dev-new-intake-multi-destination/02-nhap-du-6-dong-chia-hai-kho.png) |
| Phiếu nhập sau xác nhận | ![Phiếu nhập SD2859](./screenshots/cloud-dev-new-intake-multi-destination/03-phieu-nhap-sau-khi-xac-nhan.png) |
| Hoàn tất bước nhập tại HCM | ![Hoàn tất nhập tại HCM](./screenshots/cloud-dev-new-intake-multi-destination/04-hoan-tat-nhap-moi-hoan-toan-tai-hcm.png) |

### Hưng Yên: nhận chuyến dự kiến và bốc thêm

| Bước | Bằng chứng |
|---|---|
| Chuyến SD2860 hiện ở bảng nhập chuyến dự kiến | ![Chuyến dự kiến tại Hưng Yên](./screenshots/cloud-dev-new-intake-multi-destination/05-hyn-bang-nhap-chuyen-du-kien.png) |
| Kiểm đếm đúng ba dòng của Hưng Yên | ![Ba dòng dự kiến tại Hưng Yên](./screenshots/cloud-dev-new-intake-multi-destination/06-hyn-kiem-dem-3-dong-du-kien.png) |
| Mở biểu mẫu bốc hàng dọc đường | ![Biểu mẫu bốc thêm tại Hưng Yên](./screenshots/cloud-dev-new-intake-multi-destination/07-hyn-form-boc-hang-doc-duong.png) |
| Đã thêm đơn bốc dọc đường | ![Đơn bốc thêm tại Hưng Yên](./screenshots/cloud-dev-new-intake-multi-destination/08-hyn-da-boc-them-don.png) |
| Phiếu nhận chỉ chứa hàng Hưng Yên và đơn bốc thêm | ![Phiếu nhận Hưng Yên](./screenshots/cloud-dev-new-intake-multi-destination/09-hyn-phieu-nhap-gom-hang-boc-doc-duong.png) |
| Đơn bốc thêm đã lưu kho | ![Đơn bốc thêm lưu kho tại Hưng Yên](./screenshots/cloud-dev-new-intake-multi-destination/10-hyn-don-boc-them-da-luu-kho.png) |

### Đà Nẵng: nhận chuyến dự kiến và bốc thêm

| Bước | Bằng chứng |
|---|---|
| Chuyến SD2860 hiện ở bảng nhập chuyến dự kiến | ![Chuyến dự kiến tại Đà Nẵng](./screenshots/cloud-dev-new-intake-multi-destination/05-dad-bang-nhap-chuyen-du-kien.png) |
| Kiểm đếm đúng ba dòng của Đà Nẵng | ![Ba dòng dự kiến tại Đà Nẵng](./screenshots/cloud-dev-new-intake-multi-destination/06-dad-kiem-dem-3-dong-du-kien.png) |
| Mở biểu mẫu bốc hàng dọc đường | ![Biểu mẫu bốc thêm tại Đà Nẵng](./screenshots/cloud-dev-new-intake-multi-destination/07-dad-form-boc-hang-doc-duong.png) |
| Đã thêm đơn bốc dọc đường | ![Đơn bốc thêm tại Đà Nẵng](./screenshots/cloud-dev-new-intake-multi-destination/08-dad-da-boc-them-don.png) |
| Phiếu nhận chỉ chứa hàng Đà Nẵng và đơn bốc thêm | ![Phiếu nhận Đà Nẵng](./screenshots/cloud-dev-new-intake-multi-destination/09-dad-phieu-nhap-gom-hang-boc-doc-duong.png) |
| Đơn bốc thêm đã lưu kho | ![Đơn bốc thêm lưu kho tại Đà Nẵng](./screenshots/cloud-dev-new-intake-multi-destination/10-dad-don-boc-them-da-luu-kho.png) |

Manifest các mã, Hub đích, kết quả đối chiếu phiếu nhận và trạng thái: [manifest-routing-summary.json](./screenshots/cloud-dev-new-intake-multi-destination/manifest-routing-summary.json).

## Chạy lại

Từ thư mục `frontend`:

```powershell
$env:PLAYWRIGHT_BASE_URL="https://frontend-tms-core-dev.up.railway.app"
$env:API_URL="https://backend-tms-core-dev.up.railway.app/api/v1"
$env:E2E_EVIDENCE_DIR="<absolute-path-to-repo>\feedbacks\feedback_12_08_interhub_inbound_hy\screenshots\cloud-dev-new-intake-multi-destination"
npx playwright test e2e/169-new-intake-multi-hub-cloud.spec.ts --workers=1 --retries=0
```

Kịch bản: [169-new-intake-multi-hub-cloud.spec.ts](../../frontend/e2e/169-new-intake-multi-hub-cloud.spec.ts).
