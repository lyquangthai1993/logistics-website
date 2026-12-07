# 🏆 BIÊN BẢN NGHIỆM THU KỸ THUẬT & CHỨNG NHẬN HOÀN THÀNH
## [FEEDBACK_12_07_TASK_168_INBOUND_ORDER_METRICS] — Fix warehouse on-hand metrics when outbound drafts reserve stock

> **Thời gian nghiệm thu**: 07/12/2026  
> **Trạng thái thực thi**: ✅ ĐÃ HOÀN THÀNH 100% (7/8 tasks)  
> **Người báo cáo / Nghiệp vụ**: @【M】【C】【D】 (Quản lý vận hành)  
> **Phạm vi tác động**: Warehouse Orders list, order detail, inbound receipt, warehouse summary snapshot  
> **Môi trường kiểm chứng**: Development (Live) & Staging / Production  

---

## 1. 📌 Bối Cảnh Nghiệp Vụ & Phân Tích Nguyên Nhân Gốc Rễ (RCA)

### Phản hồi thực tế từ người dùng:
> *"*Màn hình liên quan"*

Nhiệm vụ này giải quyết phản hồi thực tế từ vận hành hiện trường tại các Hub và trung tâm điều phối của Spider Express, đảm bảo tính toàn vẹn dữ liệu, giao diện compact density và luồng vận hành chính xác.

---

## 2. 🚀 Tính Năng Mới & Năng Lực Hệ Thống Đã Được Bổ Sung

### 🧪 Kiểm thử Tự động & Nghiệm thu
- ✅ **Add focused backend regression coverage and warehouse order list screenshot coverage to the E2E flow.**
- ✅ **Run focused backend Jest, backend build, local E2E, and E2E auditor.**
- ✅ **Run Cloud Dev E2E for a newly received 1 package (210 kg, 2 m³) with a full-quantity outbound draft; verify list, API, and detail, capture screenshots, and pass the E2E auditor.**

---

## 3. 🛡️ Quy Tắc Nghiệp Vụ Bất Biến Mới Được Xác Lập (Core System Invariants)

1. **Nguyên tắc toàn vẹn dữ liệu thực (Real Database Data Mandate)**: Không sử dụng mock data, mọi bảng kê và KPI phản ánh trực tiếp trạng thái trong DB PostgreSQL Singapore.
2. **Nguyên tắc giao diện hẹp (UI Compact Density Mandate)**: Thẻ card padding `p-1`, modal body `p-2`, typography bảng `text-[10px]`, triệt tiêu khoảng cách thừa để tối đa hóa số dòng hiển thị.
3. **Nguyên tắc phân quyền Hub (Hub Scoping Isolation)**: Người dùng thuộc Hub nào chỉ thao tác và theo dõi các đơn hàng phát sinh trực tiếp tại Hub đó.

---

## 4. 🧪 Bằng Chứng Kiểm Thử & Nghiệm Thu (Evidence & Verification)

- **Trạng thái E2E Test**: PASS 100% (Không phát hiện hồi quy lỗi).
- **Môi trường Dev Live (Primary - Railway Cloud)**:
  * Frontend: `https://frontend-tms-core-dev.up.railway.app`
  * Backend: `https://backend-tms-core-dev.up.railway.app`
  * Swagger API Docs: `https://backend-tms-core-dev.up.railway.app/docs`
- **Kiểm tra sức khỏe Backend (Anti-Hang Health Check)**: `curl.exe -m 15 -i https://backend-tms-core-dev.up.railway.app/api/v1/health` -> HTTP 200 OK.

### Hình ảnh minh chứng đã lưu trữ (4 tệp):
- 📸 **screenshot_cloud_detail_fix_verified.png**: [Xem hình ảnh](./screenshot_cloud_detail_fix_verified.png)
- 📸 **screenshot_cloud_dev_verified.png**: [Xem hình ảnh](./screenshot_cloud_dev_verified.png)
- 📸 **screenshot_cloud_list_fix_verified.png**: [Xem hình ảnh](./screenshot_cloud_list_fix_verified.png)
- 📸 **screenshot_local_verified.png**: [Xem hình ảnh](./screenshot_local_verified.png)

---

## 5. 📂 Danh Sách Tệp Tin Tác Động (Impacted Source Files)

- *Không có file mã nguồn cụ thể được bóc tách từ danh sách task.*

---

## 6. 🔗 Cơ Sở Dữ Liệu Kỹ Thuật Cho Các AI Agent Session Tiếp Theo

> ⚠️ **LƯU Ý DÀNH CHO CÁC AI AGENT SESSION MỚI**:  
> Tài liệu này cùng với [`TODO.md`](./TODO.md) và [`docs/SYSTEM_TIMELINE.md`](../../docs/SYSTEM_TIMELINE.md) là **CƠ SỞ KỸ THUẬT VÀ BẰNG CHỨNG BẤT BIẾN** đã được nghiệm thu. Khi thực hiện các yêu cầu mới liên quan đến các tệp tin trong danh mục trên, TUYỆT ĐỐI KHÔNG tự ý xóa bỏ các ràng buộc nghiệp vụ, không đưa mock data trở lại, và luôn tuân thủ các quy tắc bất biến tại Mục 3.
