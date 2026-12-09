# Hướng dẫn thao tác: Bốc thêm hàng dọc đường khi nhập chuyến trung chuyển

## Mục tiêu

Hướng dẫn thủ kho đích mở chuyến nhập dự kiến, thêm hàng bốc dọc đường bằng bảng dòng hàng, sau đó xác nhận nhập kho. Mỗi Hub chỉ nhận các dòng được giao đến Hub đó cùng dòng vừa bốc thêm.

## Kết quả kiểm thử trên Cloud Dev

- Chuyến nguồn tạo ở HCM theo luồng **Mới hoàn toàn**: 5 dòng, gồm 3 dòng đến Hưng Yên và 2 dòng đến Đà Nẵng.
- Chuyến trung chuyển: `SD2864`.
- Hưng Yên dùng tài khoản `warehouse_hyn_new`; Đà Nẵng dùng tài khoản kho Đà Nẵng.
- Mỗi kho bốc thêm 1 dòng, xác nhận nhập kho và thấy hàng ở trạng thái lưu kho tại kho nhận.
- Phiếu nhập Hưng Yên gồm 4 dòng; phiếu nhập Đà Nẵng gồm 3 dòng.
- E2E Cloud Dev: **1/1 passed**. Mã kiểm thử và phân tuyến đầy đủ ở [manifest-routing-summary.json](screenshots/cloud-dev-roadside-ui-3-to-2/manifest-routing-summary.json).

## A. Kho nguồn HCM tạo chuyến có hai điểm đến

1. Đăng nhập tài khoản kho HCM, mở **Nhập kho** và chọn tab **Mới hoàn toàn**.
2. Tạo 5 dòng hàng. Chọn địa chỉ giao đến Hưng Yên cho 3 dòng đầu và Đà Nẵng cho 2 dòng còn lại.
3. Kiểm tra bảng đã hiển thị đúng 5 dòng rồi xác nhận tạo phiếu.
4. Tạo chuyến xuất trung chuyển từ 5 dòng này và xác nhận xuất.

![Bước 1 — Mở tab Mới hoàn toàn](screenshots/cloud-dev-roadside-ui-3-to-2/01-hcm-mo-tab-moi-hoan-toan-5-dong.png)

![Bước 2 — Tạo 5 dòng, chia 3 Hưng Yên và 2 Đà Nẵng](screenshots/cloud-dev-roadside-ui-3-to-2/02-nhap-5-dong-3-kho-b-2-kho-c.png)

![Bước 3 — Phiếu nhập nguồn sau khi xác nhận](screenshots/cloud-dev-roadside-ui-3-to-2/03-phieu-nhap-sau-khi-xac-nhan.png)

![Bước 4 — Hoàn tất phiếu nhập nguồn](screenshots/cloud-dev-roadside-ui-3-to-2/04-hoan-tat-nhap-moi-hoan-toan-tai-hcm.png)

## B. Thủ kho Hưng Yên nhận chuyến và bốc thêm hàng

1. Đăng nhập `warehouse_hyn_new`, mở **Nhập kho** và tìm chuyến `SD2864` trong danh sách chuyến **Dự kiến**.
2. Chọn **Tiếp tục**. Bảng kiểm đếm hiển thị 3 dòng được giao đến Hưng Yên và 2 dòng tiếp tục đến Đà Nẵng.
3. Bật **Ẩn các dòng không thuộc kho này** để tập trung vào 3 dòng Hưng Yên.
4. Chọn **Bốc thêm đơn dọc đường về Hub**. Form mở dưới dạng bảng, tương tự bảng nhập kho.
5. Nhập một dòng hàng: điểm bốc, mã vận đơn nếu có, tên mặt hàng, số kiện, khối lượng, thể tích và tỉnh/thành phố. Kho nhận được cố định là Polaris Hub - Hưng Yên.
6. Nếu cần thêm nhiều đơn, chọn **Thêm dòng hàng**; mỗi dòng tương ứng một đơn. Có thể xóa dòng chưa gửi bằng nút xóa ở cuối dòng. Trường địa chỉ giao, chứng từ và ghi chú nằm trong **Khác**.
7. Chọn **Xác nhận bốc thêm đơn về Hub**. Dòng mới xuất hiện trong bảng kiểm đếm.
8. Chọn **Xác nhận nhập kho**. Phiếu nhập chỉ gồm 3 dòng dự kiến của Hưng Yên và dòng vừa bốc thêm; không chứa 2 dòng của Đà Nẵng.
9. Sau xác nhận, kiểm tra đơn bốc thêm có trạng thái lưu kho tại Hưng Yên.

![Bước 5 — Chuyến dự kiến ở Hưng Yên](screenshots/cloud-dev-roadside-ui-3-to-2/05-hyn-bang-nhap-chuyen-du-kien.png)

![Bước 6 — Kiểm đếm 3 dòng dự kiến tại Hưng Yên](screenshots/cloud-dev-roadside-ui-3-to-2/06-hyn-kiem-dem-3-dong-du-kien.png)

![Bước 7 — Form bảng thêm hàng dọc đường tại Hưng Yên](screenshots/cloud-dev-roadside-ui-3-to-2/07-hyn-form-boc-hang-doc-duong.png)

![Bước 8 — Dòng bốc thêm đã nằm trong bảng kiểm đếm Hưng Yên](screenshots/cloud-dev-roadside-ui-3-to-2/08-hyn-da-boc-them-don.png)

![Bước 9 — Phiếu nhập Hưng Yên gồm hàng dự kiến và hàng bốc thêm](screenshots/cloud-dev-roadside-ui-3-to-2/09-hyn-phieu-nhap-gom-hang-boc-doc-duong.png)

![Bước 10 — Đơn bốc thêm đã lưu kho tại Hưng Yên](screenshots/cloud-dev-roadside-ui-3-to-2/10-hyn-don-boc-them-da-luu-kho.png)

## C. Thủ kho Đà Nẵng nhận phần hàng của mình

Thực hiện các bước tương tự ở mục B bằng tài khoản kho Đà Nẵng:

1. Mở chuyến `SD2864` trong danh sách **Dự kiến** và chọn **Tiếp tục**.
2. Bật **Ẩn các dòng không thuộc kho này**. Bảng còn 2 dòng Đà Nẵng.
3. Chọn **Bốc thêm đơn dọc đường về Hub**, nhập một dòng hàng. Kho nhận cố định là Magellan Hub - Đà Nẵng.
4. Xác nhận bốc thêm, sau đó xác nhận nhập kho.
5. Phiếu nhập gồm đúng 2 dòng Đà Nẵng và dòng bốc thêm; đơn mới chuyển sang lưu kho tại Đà Nẵng.

![Bước 11 — Chuyến dự kiến ở Đà Nẵng](screenshots/cloud-dev-roadside-ui-3-to-2/05-dad-bang-nhap-chuyen-du-kien.png)

![Bước 12 — Kiểm đếm 2 dòng dự kiến tại Đà Nẵng](screenshots/cloud-dev-roadside-ui-3-to-2/06-dad-kiem-dem-2-dong-du-kien.png)

![Bước 13 — Form bảng thêm hàng dọc đường tại Đà Nẵng](screenshots/cloud-dev-roadside-ui-3-to-2/07-dad-form-boc-hang-doc-duong.png)

![Bước 14 — Dòng bốc thêm đã nằm trong bảng kiểm đếm Đà Nẵng](screenshots/cloud-dev-roadside-ui-3-to-2/08-dad-da-boc-them-don.png)

![Bước 15 — Phiếu nhập Đà Nẵng gồm hàng dự kiến và hàng bốc thêm](screenshots/cloud-dev-roadside-ui-3-to-2/09-dad-phieu-nhap-gom-hang-boc-doc-duong.png)

![Bước 16 — Đơn bốc thêm đã lưu kho tại Đà Nẵng](screenshots/cloud-dev-roadside-ui-3-to-2/10-dad-don-boc-them-da-luu-kho.png)

## Điểm cần đối chiếu

- Phần tóm tắt **Dỡ tại kho này** chỉ xuất hiện một lần trong màn kiểm đếm.
- Hưng Yên chỉ xác nhận các dòng Hưng Yên; Đà Nẵng chỉ xác nhận các dòng Đà Nẵng.
- Dòng bốc thêm gắn với đúng chuyến và Hub hiện tại.
- Khi nhập xong, đơn bốc thêm hiển thị lưu kho tại Hub nhận.
- Ảnh trong tài liệu là ảnh chụp thực tế từ Cloud Dev sau khi deployment đạt `SUCCESS` và đã active cutover.
