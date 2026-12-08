# Hướng dẫn kiểm thử: Nhập chuyến trung chuyển và bốc hàng dọc đường tại Hưng Yên

## Mục tiêu

Hướng dẫn này mô tả từng nghiệp vụ và thao tác kiểm thử luồng chuyến trung chuyển HCM → Hưng Yên, thêm đơn bốc dọc đường tại Hưng Yên, nhập chọn lọc, in phiếu và xác nhận trạng thái lưu kho. Ảnh đính kèm được chụp trực tiếp từ lần chạy Playwright local đã qua.

## Kết quả lần chạy

- Ngày chạy: **08/12/2026**.
- Môi trường: local frontend `http://localhost:4000`, local backend `http://localhost:4001/api/v1`, dùng DB copy dành cho dev/test.
- Kết quả local: **2/2 Playwright E2E passed**; bao gồm HCM → Hưng Yên → HCM và chuyến dự kiến Phú Yên có xác nhận phiếu nhập, trạng thái lưu kho.
- Kết quả Cloud Dev: **2/2 Playwright E2E passed** (47,9 giây), gồm HCM → Hưng Yên → HCM và chuyến dự kiến Phú Yên.
- E2E Code Auditor (spec của task): **50/50, PASS, không có Auto-FAIL** (2 test, 105 assertions).
- Frontend typecheck, frontend production build, backend build và `git diff --check` đều đạt.
- Lệnh audit toàn bộ thư mục E2E trả exit 1 do các test legacy khác có cảnh báo/mock tồn tại ngoài phạm vi task; spec này được audit riêng và đạt 50/50.
- Local dev overlay hiện ghi nhận hydration mismatch/duplicate `null` key trên màn hình tổng hợp đơn hàng. Nghiệp vụ test vẫn hoàn thành, nhưng overlay `1 Issue` còn xuất hiện trên ảnh Phú Yên; lỗi này chưa được truy nguyên trong phạm vi thay đổi.
- Test tự tạo dữ liệu có mã duy nhất, rollback chuyến và xóa các đơn sau khi chạy. Không sử dụng chuyến SD2796 hay ghi dữ liệu vào Production.
- Lượt xác minh Cloud Dev cuối chạy sau deployment backend `b34dba7` và frontend `f6f5a72`; cả hai deployment `SUCCESS`, đúng SHA, đã cutover. Health: backend HTTP 200, frontend HTTP 307.
- Tài khoản Dev `warehouse_hyn_new` được xác nhận thuộc Polaris Hub - Hưng Yên (Hub ID 99); HCM account thuộc Andromeda Hub - HCM (Hub ID 1). Test lấy Hub ID từ `/auth/me`, không hardcode ID giữa local và Dev.
- Kịch bản: [169-interhub-inbound-hyn.spec.ts](../../frontend/e2e/169-interhub-inbound-hyn.spec.ts).

## Vai trò và chuẩn bị

| Vai trò | Tài khoản kiểm thử | Nghiệp vụ |
|---|---|---|
| Thủ kho HCM | `USER_WAREHOUSE_HCM` | Tạo hàng ban đầu và lập chuyến đi Hưng Yên |
| Thủ kho Hưng Yên | `warehouse_hyn_new` | Nhận chuyến, bốc thêm hàng dọc đường, nhập kho và xuất chuyến quay về HCM |
| Quản trị viên | `USER_ADMIN` | Dọn dữ liệu kiểm thử sau khi chạy |

Trước khi chạy, khởi động local server bằng `npm run dev:ensure`, xác nhận cổng 4000 và 4001 sẵn sàng, đồng thời kiểm tra tài khoản trong `frontend/e2e/helpers/auth.ts`. Local DB chưa có `warehouse_hyn_new`, vì vậy spec tạo tài khoản tạm cùng username, Hub và mật khẩu của super admin chỉ trên **localhost** rồi xóa sau test. Cloud Dev dùng tài khoản `warehouse_hyn_new` đã có sẵn; spec đọc Hub ID từ hồ sơ tài khoản. Chạy lệnh từ thư mục `frontend`:

```powershell
$env:PLAYWRIGHT_BASE_URL="http://localhost:4000"
$env:API_URL="http://localhost:4001/api/v1"
$env:E2E_EVIDENCE_DIR="<absolute-path-to-repo>\feedbacks\feedback_12_08_interhub_inbound_hy\screenshots"
npx playwright test e2e/169-interhub-inbound-hyn.spec.ts --retries=0 --reporter=line
```

Khởi tạo ba đơn nguồn, tạo chuyến HCM → Hưng Yên và xác nhận xuất được chuẩn bị bằng API trong test để có dữ liệu thật và mã chuyến duy nhất. Các bước nghiệp vụ nhận tại Hưng Yên và chuyến quay về HCM được thao tác qua giao diện; thao tác lập/xác nhận xuất chuyến quay về được chuẩn bị bằng API. Kịch bản Phú Yên cũng tạo dữ liệu thật qua API và thao tác nhập qua giao diện. Không dùng mock API hoặc dữ liệu giả.

## Kịch bản thao tác và bằng chứng màn hình

### 1. Mở màn hình nhập kho tại Hưng Yên

1. Đăng nhập bằng `USER_WAREHOUSE_HYN`.
2. Mở **Kho hàng → Nhập kho**.
3. Xác nhận tiêu đề cho biết Hub hiện tại là Polaris Hub - Hưng Yên và bảng chuyến/phiếu nhập tải được.

Kết quả mong đợi: thủ kho Hưng Yên thao tác trong đúng phạm vi kho của mình.

![Màn hình nhập kho tại Hưng Yên](./screenshots/01-hyn-inbound-board.png)

### 2. Chọn chuyến trung chuyển do HCM tạo

1. Chọn **Tạo đơn nhập mới**.
2. Chọn tab **Luân chuyển nội bộ**.
3. Tìm mã chuyến `SD...` do test tạo, nhấn Enter và chọn chuyến.
4. Kiểm tra tuyến hiển thị Andromeda Hub - HCM → Polaris Hub - Hưng Yên.

Kết quả mong đợi: tài khoản Hưng Yên có thể tiếp nhận điểm dừng của chuyến được tạo bởi tài khoản Hub khác.

![Tìm và chọn chuyến trung chuyển](./screenshots/02-chon-chuyen-trung-chuyen.png)

### 3. Kiểm tra bảng kiểm đếm hàng về Hub

1. Xác nhận màn hình nhập trung chuyển hiển thị ba dòng ban đầu.
2. Kiểm tra mã đơn, địa chỉ nhận, hàng hóa, số kiện, khối lượng và thể tích.
3. Xác nhận có thao tác **Bốc thêm đơn dọc đường về Hub** ngay trong luồng nhập.

Kết quả mong đợi: lưới kiểm đếm có thể thao tác như nhập kho thường; hàng chưa nhập vẫn có thể bỏ khỏi lần nhập hiện tại.

![Bảng kiểm đếm hàng về Hub](./screenshots/03-luoi-kiem-dem-hang-ve-hub.png)

### 4. Nhập thông tin đơn bốc dọc đường

1. Nhấn **Bốc thêm đơn dọc đường về Hub**.
2. Điền điểm bốc hàng dọc đường.
3. Điền mã đơn nếu có; trường mã có thể để trống để hệ thống cấp mã.
4. Điền tên hàng, số kiện, khối lượng, thể tích và thông tin bổ sung nếu có.
5. Kiểm tra kho đích là kho hiện tại Polaris Hub - Hưng Yên.
6. Nhấn **Xác nhận bốc thêm đơn về Hub**.

Kết quả mong đợi: form làm rõ nơi bốc và Hub nhận, đơn vừa bốc được gắn vào chuyến nhưng vẫn là hàng đang trên xe cho tới khi xác nhận nhập kho.

![Form bốc hàng dọc đường](./screenshots/04-form-boc-hang-doc-duong.png)

### 5. Xác nhận đơn bốc dọc đường đã được thêm vào chuyến

1. Xác nhận form đóng sau khi lưu.
2. Kiểm tra bảng nhập có thêm dòng đơn vừa bốc.
3. Đối chiếu mã đơn và số kiện vừa nhập.

Kết quả mong đợi: số dòng tăng từ ba lên bốn; manifest ghi nhận đơn trên xe và chưa đánh dấu đã nhận tại Hub.

![Đơn bốc dọc đường xuất hiện trong bảng](./screenshots/05-da-them-don-boc-doc-duong.png)

### 6. Bỏ các dòng không nhập tại Hưng Yên

1. Dùng nút xóa dòng trên hai đơn không được nhận ở Hưng Yên.
2. Giữ lại một đơn chuyển từ chuyến gốc và đơn bốc dọc đường.
3. Xác nhận bảng còn đúng hai dòng trước khi nhập.

Kết quả mong đợi: thao tác bỏ dòng chỉ bỏ khỏi lần nhận tại Hưng Yên; hàng bị bỏ không xuất hiện trong phiếu nhận của Hub này.

![Bảng chỉ còn hai dòng dự kiến nhập](./screenshots/06-chi-con-hai-dong-du-kien-nhap.png)

### 7. Xác nhận nhập và đối chiếu phiếu nhập

1. Nhấn **Xác nhận nhập kho (2 dòng)**.
2. Chờ phiếu nhập kho mở.
3. Đối chiếu phiếu có đơn giữ lại từ chuyến gốc và đơn bốc dọc đường.
4. Xác nhận đơn thứ ba bị bỏ ở bước trước không xuất hiện trên phiếu.
5. Có thể chọn khổ giấy và nhấn **In phiếu nhập**.

Kết quả mong đợi: phiếu chỉ chứa đúng hai đơn, tổng ba kiện trong dữ liệu test. API đọc phiếu và manifest cũng được kiểm tra bằng Playwright.

![Phiếu nhập sau khi xác nhận](./screenshots/07-xac-nhan-nhap-kho.png)

### 8. Kiểm tra trạng thái đơn trong kho

1. Mở **Kho hàng → Tổng hợp đơn hàng tại kho**.
2. Tìm mã đơn bốc dọc đường.
3. Xác nhận trạng thái hiển thị `LƯU KHO`.
4. Đối chiếu qua manifest: dòng này đã nhận tại Hưng Yên và có trạng thái Hub `INBOUND`.

Kết quả mong đợi: đơn không còn hiển thị `Đang vận chuyển` sau khi Hưng Yên xác nhận nhập kho.

![Đơn bốc dọc đường đã lưu kho](./screenshots/08-don-boc-doc-duong-da-luu-kho.png)

### 9. Chuyến dự kiến nhập có điểm nhận Xe Bo Phú Yên

> Trong DB test, địa điểm Phú Yên đang được cấu hình là **Xe Bo Phú Yên**, Hub cấp 2. Test tạo một tài khoản thủ kho tạm gán đúng Hub này bằng API quản trị, chỉ trong DB local; tài khoản được xóa khi test kết thúc.

1. HCM tạo một chuyến nháp có hai dòng: một đơn đến Xe Bo Phú Yên, một đơn đến Polaris Hub - Hưng Yên.
2. Khi chuyến còn là nháp và HCM chưa xác nhận xuất, đăng nhập thủ kho Xe Bo Phú Yên và gọi danh sách chuyến nhập. Chuyến nháp phải chưa xuất hiện.
3. HCM xác nhận xuất chuyến.
4. Tải lại danh sách chuyến nhập ở Phú Yên. Chuyến dự kiến phải xuất hiện, với số dòng dự kiến dỡ tại Phú Yên lớn hơn 0.
5. Mở chuyến trên giao diện Phú Yên. Xác nhận dòng đi Phú Yên có thể dỡ tại Hub này; dòng đi Hưng Yên được nhận diện là dòng của Hub khác.

Kết quả mong đợi: chuyến chỉ vào danh sách nhập sau khi Hub nguồn xác nhận xuất; dữ liệu của điểm nhận hiện tại được phân biệt với các điểm đến khác trên cùng xe.

![Chuyến dự kiến nhập xuất hiện ở Phú Yên sau khi HCM xác nhận xuất](./screenshots/09-xe-bo-phu-yen-thay-chuyen-du-kien-nhap.png)

### 10. Bốc dọc đường trong bảng kiểm đếm nhiều điểm đến

1. Trong chuyến vừa mở, kiểm tra giao diện đang dùng bảng kiểm đếm nhiều điểm dừng.
2. Xác nhận thao tác **Bốc thêm đơn dọc đường về Hub** vẫn hiện khi chuyến có dòng dành cho Hub khác.
3. Mở form, kiểm tra kho nhận hiển thị Xe Bo Phú Yên.
4. Nhập điểm bốc, mã đơn, hàng hóa, số kiện và tỉnh/thành; xác nhận thêm vào chuyến.
5. Đọc manifest bằng API với tài khoản Phú Yên: đơn mới phải thuộc đúng Hub hiện tại, có số kiện đang trên xe, và chưa được đánh dấu đã nhận.

Kết quả mong đợi: hàng bốc dọc đường được thêm vào cùng chuyến đang tới Phú Yên, không tạo chuyến thứ hai và không ghi tồn kho trước lúc thủ kho xác nhận nhập.

![Bảng kiểm đếm nhiều Hub vẫn có thao tác bốc dọc đường](./screenshots/10-bang-nhap-chuyen-du-kien-phu-yen.png)

![Form bốc dọc đường tại Phú Yên](./screenshots/11-form-boc-doc-duong-phu-yen.png)

![Đơn bốc dọc đường được gắn vào chuyến Phú Yên](./screenshots/12-don-boc-doc-duong-gan-vao-chuyen-phu-yen.png)

### 11. Xác nhận nhận hàng tại Phú Yên và kiểm tra trạng thái tồn kho

1. Sau khi thêm đơn dọc đường, kiểm tra đơn đang trên xe và chưa được ghi nhận là đã nhập tại Phú Yên.
2. Nhấn nút **Xác nhận nhập kho** và mở phiếu nhập.
3. Đối chiếu phiếu có đơn nguồn đi Phú Yên và đơn vừa bốc dọc đường.
4. Xác nhận phiếu không có dòng dành cho Hưng Yên.
5. Mở **Kho hàng → Tổng hợp đơn hàng tại kho**, tìm mã đơn dọc đường.
6. Xác nhận trạng thái đơn là `LƯU KHO` tại Phú Yên.

Kết quả mong đợi: hàng bốc dọc đường chỉ chuyển sang tồn kho Phú Yên sau thao tác xác nhận nhập; phiếu không nhận nhầm hàng được phân bổ cho điểm Hub khác.

![Phiếu nhập tại Phú Yên chỉ có hàng thực nhận](./screenshots/13-phieu-nhap-du-kien-phu-yen.png)

![Đơn bốc dọc đường đã lưu kho tại Phú Yên](./screenshots/14-don-doc-duong-luu-kho-phu-yen.png)

### 12. Kiểm thử chiều quay về Hưng Yên → HCM

1. Sau khi hàng đã lưu kho tại Hưng Yên, tài khoản `warehouse_hyn_new` xuất một đơn đã nhận về Andromeda Hub - HCM.
2. Đăng nhập thủ kho HCM, mở **Kho hàng → Nhập kho → Luân chuyển nội bộ**.
3. Tìm chuyến quay về do Hưng Yên tạo và chọn chuyến.
4. Xác nhận mã đơn quay về có trong bảng kiểm đếm và nhấn **Xác nhận nhập kho**.
5. Đối chiếu phiếu nhập của HCM và trạng thái đơn trong tổng hợp đơn hàng tại kho.

Kết quả mong đợi: Hưng Yên xuất được hàng đang lưu kho về HCM; HCM nhận đúng đơn từ chuyến quay về, phiếu gắn với chuyến đó và đơn hiển thị `LƯU KHO` tại HCM.

![HCM thấy chuyến quay về từ Hưng Yên](./screenshots/15-chuyen-hung-yen-ve-hcm-cho-nhap.png)

![Phiếu nhập HCM từ chuyến Hưng Yên](./screenshots/16-phieu-nhap-hcm-tu-chuyen-hung-yen.png)

![Đơn quay về đã lưu kho tại HCM](./screenshots/17-don-nhap-lai-hcm-luu-kho.png)

### 13. Ảnh xác minh từ Cloud Dev

Các ảnh dưới đây là ảnh chụp trực tiếp từ lượt E2E Cloud Dev đạt 2/2; mã chuyến và mã đơn được sinh riêng trong lần chạy, không phải dữ liệu Production.

![Cloud Dev: bảng chuyến nhập Hưng Yên](./screenshots/cloud-dev-final/screenshot_01-hyn-inbound-board_verified.png)

![Cloud Dev: phiếu HCM nhận lại chuyến từ Hưng Yên](./screenshots/cloud-dev-final/screenshot_16-phieu-nhap-hcm-tu-chuyen-hung-yen_verified.png)

![Cloud Dev: đơn quay về đã lưu kho tại HCM](./screenshots/cloud-dev-final/screenshot_17-don-nhap-lai-hcm-luu-kho_verified.png)

### 14. Một chuyến HCM giao đến hai Hub: Hưng Yên và Đà Nẵng

Ca này kiểm tra một chuyến có bốn dòng hàng, trong đó hai dòng giao Polaris Hub - Hưng Yên và hai dòng giao Magellan Hub - Đà Nẵng.

1. Đăng nhập kho HCM và tạo tồn kiểm thử gồm hai đơn dành cho Hưng Yên, hai đơn dành cho Đà Nẵng.
2. Tạo một chuyến xuất duy nhất. Gán `destinationHubId` và địa chỉ giao Hưng Yên cho hai dòng đầu; gán Hub ID và địa chỉ Đà Nẵng cho hai dòng còn lại.
3. Trước khi HCM xác nhận xuất, kiểm tra cả hai Hub chưa thấy chuyến trong danh sách nhập dự kiến.
4. HCM xác nhận xuất chuyến. Kiểm tra Hưng Yên và Đà Nẵng đều thấy cùng mã chuyến.
5. Đăng nhập Hưng Yên, mở chuyến. Bảng ban đầu có bốn dòng manifest; bật **Ẩn các dòng không thuộc kho này**. Bảng còn đúng hai mã đơn Hưng Yên.
6. Xác nhận nhập kho tại Hưng Yên. Phiếu nhập phải có hai mã Hưng Yên và không có hai mã Đà Nẵng.
7. Đăng nhập Đà Nẵng, mở cùng chuyến. Bật **Ẩn các dòng không thuộc kho này**; bảng còn đúng hai mã Đà Nẵng.
8. Xác nhận nhập kho tại Đà Nẵng. Phiếu nhập phải có hai mã Đà Nẵng và không có hai mã Hưng Yên.
9. Đối chiếu API receipt-data và manifest theo từng Hub: mỗi Hub có đúng hai dòng đã nhận tại Hub đó.

**Kết quả local:** PASS; một chuyến, bốn mã hàng, hai Hub nhận riêng hai dòng mỗi nơi. Test rollback chuyến, xóa đơn phát sinh và xóa tài khoản Hưng Yên tạm trên local.

![Màn hình nhập chuyến nhiều Hub tại Hưng Yên](./screenshots/mixed-destination-trip/mixed-trip-hyn-inbound.png)

![Phiếu nhập chỉ có hai đơn Hưng Yên](./screenshots/mixed-destination-trip/mixed-trip-hyn-receipt.png)

![Màn hình nhập chuyến nhiều Hub tại Đà Nẵng](./screenshots/mixed-destination-trip/mixed-trip-dad-inbound.png)

![Phiếu nhập chỉ có hai đơn Đà Nẵng](./screenshots/mixed-destination-trip/mixed-trip-dad-receipt.png)


### 15. Ba chuyến nhiều Hub, thủ kho từng điểm bốc thêm dọc đường

Mỗi chuyến xuất phát từ một Hub, có hai điểm nhận. Ở mỗi điểm nhận, đăng nhập tài khoản thủ kho đích, thêm một đơn bốc dọc đường vào đúng chuyến, rồi nhập kho tại điểm đó.

| Chuyến | Số dòng xuất ban đầu | Thứ tự điểm nhận và dòng tại Hub | Kết quả |
|---|---:|---|---|
| HCM → Đà Nẵng → Hưng Yên | 8 | Đà Nẵng: 3 + 1 bốc thêm; Hưng Yên: 5 + 1 bốc thêm | PASS |
| Đà Nẵng → HCM → Hưng Yên | 6 | HCM: 2 + 1 bốc thêm; Hưng Yên: 4 + 1 bốc thêm | PASS |
| Hưng Yên → HCM → Đà Nẵng | 3 | HCM: 1 + 1 bốc thêm; Đà Nẵng: 2 + 1 bốc thêm | PASS |

Tổng cộng: 17 dòng xuất ban đầu, 6 đơn bốc dọc đường và 6 phiếu nhập theo từng Hub.

Các bước cho mỗi chuyến:

1. Hub nguồn tạo đủ đơn tồn kho theo số lượng và địa chỉ nhận trong bảng trên.
2. Tạo **một chuyến xuất** có dòng hàng phân bổ đến cả hai Hub đích; xác nhận cả hai Hub chưa thấy chuyến trước khi nguồn xuất.
3. Xác nhận xuất chuyến tại Hub nguồn. Đăng nhập thủ kho Hub đích thứ nhất, tìm cùng mã chuyến.
4. Bật **Ẩn các dòng không thuộc kho này**. Bảng phải chỉ còn số dòng gốc dành cho Hub hiện tại; không được có hàng bốc dọc đường của điểm dừng trước.
5. Dùng **Bốc thêm đơn dọc đường về Hub** để thêm một mã hàng mới. Kiểm tra manifest ghi đơn mới là hàng đang trên xe và chưa nhận.
6. Xác nhận nhập kho. Phiếu phải có đúng các dòng gốc của Hub hiện tại và đơn vừa bốc; không có dòng dành cho Hub khác hoặc đơn đã nhận ở điểm dừng trước.
7. Đăng nhập Hub đích kế tiếp, mở cùng chuyến và lặp lại các bước lọc, bốc thêm, xác nhận nhập.
8. Đối chiếu receipt-data và manifest riêng bằng token từng Hub. Các dòng nhận trước vẫn được giữ trong lịch sử chuyến, nhưng không được cộng lại vào phiếu tại Hub sau.

Ảnh của mỗi điểm nhận gồm **bảng nhập → form bốc thêm → phiếu nhập**:

| Chuyến / Hub nhận | Bảng nhập | Form bốc thêm | Phiếu nhập |
|---|---|---|---|
| HCM → Đà Nẵng | [Ảnh](./screenshots/three-trip-roadside/trip-1-dad-inbound.png) | [Ảnh](./screenshots/three-trip-roadside/trip-1-dad-roadside-form.png) | [Ảnh](./screenshots/three-trip-roadside/trip-1-dad-receipt.png) |
| HCM → Hưng Yên | [Ảnh](./screenshots/three-trip-roadside/trip-1-hyn-inbound.png) | [Ảnh](./screenshots/three-trip-roadside/trip-1-hyn-roadside-form.png) | [Ảnh](./screenshots/three-trip-roadside/trip-1-hyn-receipt.png) |
| Đà Nẵng → HCM | [Ảnh](./screenshots/three-trip-roadside/trip-2-hcm-inbound.png) | [Ảnh](./screenshots/three-trip-roadside/trip-2-hcm-roadside-form.png) | [Ảnh](./screenshots/three-trip-roadside/trip-2-hcm-receipt.png) |
| Đà Nẵng → Hưng Yên | [Ảnh](./screenshots/three-trip-roadside/trip-2-hyn-inbound.png) | [Ảnh](./screenshots/three-trip-roadside/trip-2-hyn-roadside-form.png) | [Ảnh](./screenshots/three-trip-roadside/trip-2-hyn-receipt.png) |
| Hưng Yên → HCM | [Ảnh](./screenshots/three-trip-roadside/trip-3-hcm-inbound.png) | [Ảnh](./screenshots/three-trip-roadside/trip-3-hcm-roadside-form.png) | [Ảnh](./screenshots/three-trip-roadside/trip-3-hcm-receipt.png) |
| Hưng Yên → Đà Nẵng | [Ảnh](./screenshots/three-trip-roadside/trip-3-dad-inbound.png) | [Ảnh](./screenshots/three-trip-roadside/trip-3-dad-roadside-form.png) | [Ảnh](./screenshots/three-trip-roadside/trip-3-dad-receipt.png) |

**Kết quả local:** PASS. Dữ liệu kiểm thử gồm ba chuyến, 17 đơn nguồn và 6 đơn bốc dọc đường đã được rollback/xóa sau khi chạy.

**Kết quả Cloud Dev:** PASS (1/1, khoảng 1 phút 5 giây). Chạy trên frontend `f6f5a726e6a21a70e40bd64a9f92dd3bf52d6a10` và backend `b34dba7ce5eff89db6628f4a3ff5ed43f713ce40`; deployment đều `SUCCESS`, active deployment khớp latest. Test cleanup xác nhận rollback ba chuyến và xóa toàn bộ đơn nguồn, đơn bốc dọc đường.

Ảnh chụp trực tiếp từ lượt Cloud Dev gồm bảng nhập, form bốc thêm và phiếu nhập ở cả sáu điểm nhận:

| Chuyến / Hub nhận | Bảng nhập | Form bốc thêm | Phiếu nhập |
|---|---|---|---|
| HCM → Đà Nẵng | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-1-dad-inbound.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-1-dad-roadside-form.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-1-dad-receipt.png) |
| HCM → Hưng Yên | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-1-hyn-inbound.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-1-hyn-roadside-form.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-1-hyn-receipt.png) |
| Đà Nẵng → HCM | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-2-hcm-inbound.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-2-hcm-roadside-form.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-2-hcm-receipt.png) |
| Đà Nẵng → Hưng Yên | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-2-hyn-inbound.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-2-hyn-roadside-form.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-2-hyn-receipt.png) |
| Hưng Yên → HCM | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-3-hcm-inbound.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-3-hcm-roadside-form.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-3-hcm-receipt.png) |
| Hưng Yên → Đà Nẵng | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-3-dad-inbound.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-3-dad-roadside-form.png) | [Cloud](./screenshots/cloud-dev-three-trip-roadside/trip-3-dad-receipt.png) |

### 16. Ca đúng số lượng HCM → Đà Nẵng 3 dòng, Hưng Yên 2 dòng

Ca bổ sung theo yêu cầu cụ thể: HCM xuất **một chuyến** gồm 3 đơn đến Đà Nẵng và 2 đơn đến Hưng Yên. Thủ kho Đà Nẵng bốc thêm một đơn tại điểm Đà Nẵng; thủ kho Hưng Yên bốc thêm một đơn tại điểm Hưng Yên.

1. Trước khi xuất, xác nhận cả Đà Nẵng và Hưng Yên chưa thấy chuyến dự kiến.
2. HCM xác nhận xuất chuyến; cả hai Hub nhận diện cùng mã chuyến.
3. Đà Nẵng lọc đúng 3 dòng, bốc thêm 1 đơn, rồi nhập 4 dòng. Phiếu Đà Nẵng không có đơn Hưng Yên.
4. Hưng Yên mở cùng chuyến; manifest còn giữ đơn đã bốc/nhập ở Đà Nẵng nhưng bảng lọc Hưng Yên chỉ có 2 dòng Hưng Yên.
5. Hưng Yên bốc thêm 1 đơn rồi nhập 3 dòng. Phiếu Hưng Yên không nhận lại đơn của Đà Nẵng.

**Kết quả:** PASS trên local và Cloud Dev. Test xác nhận cleanup chuyến và toàn bộ đơn test.

| Hub nhận | Màn hình nhập | Form bốc thêm | Phiếu nhập |
|---|---|---|---|
| Đà Nẵng: 3 + 1 bốc thêm | [Cloud](./screenshots/cloud-dev-four-trip-roadside/trip-4-dad-inbound.png) | [Cloud](./screenshots/cloud-dev-four-trip-roadside/trip-4-dad-roadside-form.png) | [Cloud](./screenshots/cloud-dev-four-trip-roadside/trip-4-dad-receipt.png) |
| Hưng Yên: 2 + 1 bốc thêm | [Cloud](./screenshots/cloud-dev-four-trip-roadside/trip-4-hyn-inbound.png) | [Cloud](./screenshots/cloud-dev-four-trip-roadside/trip-4-hyn-roadside-form.png) | [Cloud](./screenshots/cloud-dev-four-trip-roadside/trip-4-hyn-receipt.png) |

Ảnh local tương ứng được lưu trong `screenshots/local-four-trip-roadside/`.

### Ảnh sau từng thao tác giao diện

Trong lượt E2E chụp chi tiết, mỗi điểm nhận có 11 ảnh theo trình tự: đăng nhập, vào màn hình nhập, mở tạo nhập, chọn luân chuyển, tìm chuyến, mở manifest, lọc dòng theo Hub, mở form bốc thêm, hoàn tất form, thêm đơn vào chuyến và mở phiếu nhập. Tổng cộng 88 ảnh cho tám điểm nhận của bốn chuyến.

Ca đúng 3 đơn Đà Nẵng + 2 đơn Hưng Yên:

| Thao tác | Đà Nẵng (local) | Hưng Yên (local) | Đà Nẵng (Cloud) | Hưng Yên (Cloud) |
|---|---|---|---|---|
| Đăng nhập thủ kho* | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-login.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-login.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-1-dad-login.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-1-hyn-login.png) |
| Mở màn hình nhập kho | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-inbound-home.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-inbound-home.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-inbound-home.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-inbound-home.png) |
| Bắt đầu tạo đơn nhập | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-create-inbound.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-create-inbound.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-create-inbound.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-create-inbound.png) |
| Chọn luân chuyển nội bộ | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-transfer-list.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-transfer-list.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-transfer-list.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-transfer-list.png) |
| Tìm chuyến | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-trip-search-result.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-trip-search-result.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-trip-search-result.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-trip-search-result.png) |
| Mở manifest chuyến | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-manifest-all-rows.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-manifest-all-rows.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-manifest-all-rows.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-manifest-all-rows.png) |
| Lọc dòng thuộc Hub | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-hub-filtered-rows.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-hub-filtered-rows.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-hub-filtered-rows.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-hub-filtered-rows.png) |
| Mở form bốc dọc đường | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-roadside-form-open.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-roadside-form-open.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-roadside-form-open.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-roadside-form-open.png) |
| Hoàn tất thông tin bốc thêm | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-roadside-form.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-roadside-form.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-roadside-form.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-roadside-form.png) |
| Đơn đã thêm, sẵn sàng nhập | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-inbound.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-inbound.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-inbound.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-inbound.png) |
| Phiếu nhập sau xác nhận | [Ảnh](./screenshots/local-step-by-step/trip-4-dad-receipt.png) | [Ảnh](./screenshots/local-step-by-step/trip-4-hyn-receipt.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-dad-receipt.png) | [Ảnh](./screenshots/cloud-dev-step-by-step/trip-4-hyn-receipt.png) |

\* Cloud Dev đăng nhập một lần cho mỗi Hub rồi giữ phiên trong các chuyến kế tiếp. Ảnh login HCM: [Ảnh](./screenshots/cloud-dev-step-by-step/trip-2-hcm-login.png).

### Kết quả xác minh ảnh theo từng thao tác

- Local: case bốn chuyến đạt **1/1**, toàn spec đạt **5/5**, E2E auditor đạt **50/50**; thư mục `screenshots/local-step-by-step/` có đủ 88 ảnh, bao gồm cả case HCM → Đà Nẵng 3 dòng và Hưng Yên 2 dòng.
- Cloud Dev: case bốn chuyến đạt **1/1** trên frontend `4827e1f` và backend `b34dba7`; frontend Railway `SUCCESS`, SHA khớp và active deployment khớp latest. Health check: frontend HTTP 307, backend HTTP 200. Build retry từ cùng source đã hoàn tất và cutover.
- Cloud Dev có **83 ảnh** trong `screenshots/cloud-dev-step-by-step/`: ba ảnh đăng nhập (mỗi Hub một phiên) và mười bước nhận hàng cho mỗi một trong tám điểm dừng. Phiên được giữ giữa các chuyến của cùng Hub để tránh giới hạn tần suất đăng nhập.
- Lượt Cloud thử trước khi sửa cách đăng nhập bị giới hạn tần suất ở chặng cuối. Test đã chạy khối `finally` để dọn dữ liệu; 66 ảnh dở của lượt đó đã bị xóa và không được dùng làm bằng chứng.

## Tiêu chí đạt / không đạt

| Hạng mục | Đạt khi |
|---|---|
| Phân quyền theo Hub | HCM tạo chuyến; Hưng Yên có thể thao tác điểm dừng nhận của mình |
| Thêm hàng dọc đường | Đơn mới gắn với chuyến và trước khi nhận vẫn được xem là hàng trên xe |
| Nhập chọn lọc | Chỉ các dòng được giữ lại được nhập tại Hưng Yên |
| Phiếu nhập | Chỉ hiển thị hàng thực nhận tại Hưng Yên; không lấy toàn bộ manifest xuất ban đầu |
| Trạng thái kho | Đơn bốc dọc đường sau khi nhận hiển thị `LƯU KHO` |
| Dọn dữ liệu | Test rollback chuyến và xóa đơn test; không thay đổi dữ liệu Production |
| Chuyến dự kiến nhập | Chuyến nháp chưa xuất không hiện ở Hub đích; sau khi HCM xuất, đúng Hub đích thấy chuyến để tiếp nhận |
| Nhiều điểm nhận | Dòng đi Hub khác được phân biệt; thao tác bốc dọc đường vẫn có ở bảng kiểm đếm nhiều điểm dừng |
| Nhận tại Phú Yên | Phiếu nhận chỉ có dòng dành cho Phú Yên và hàng bốc thêm; đơn dọc đường hiện `LƯU KHO` sau xác nhận |
| Hai chiều HCM ↔ Hưng Yên | Hưng Yên nhận hàng từ HCM, xuất hàng lưu kho quay về; HCM nhận lại đúng chuyến và đơn lưu kho tại HCM |
| Một chuyến giao nhiều Hub | Hưng Yên và Đà Nẵng cùng thấy chuyến; mỗi Hub chỉ nhập và in đúng các dòng dành cho Hub đó |
| Ba chuyến hai điểm nhận có bốc dọc đường | Mỗi Hub nhận đúng dòng gốc và đơn bốc thêm của mình; phiếu ở điểm sau không nhận lại đơn đã nhập ở điểm trước |
| HCM 3 dòng đến Đà Nẵng + 2 dòng đến Hưng Yên | Cả hai Hub cùng nhận chuyến, bốc thêm độc lập và phiếu mỗi Hub chỉ có dòng gốc cùng dòng bốc thêm của Hub đó |

Nếu bất kỳ điều kiện nào trên không đạt, ghi nhận mã chuyến test, mã đơn, response API và screenshot tương ứng; không đánh dấu nghiệm thu.
