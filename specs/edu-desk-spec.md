# ĐẶC TẢ DỰ ÁN TỔNG QUAN: EDUDESK LOCAL

## 1. Tổng quan Dự án (Project Overview)
*   **Mục tiêu**: Xây dựng một ứng dụng web cá nhân (local-first) phục vụ việc học nghiệp vụ sư phạm và quản lý công việc thực tập.
*   **Đối tượng người dùng**: Chỉ 1 người dùng duy nhất (chạy trên máy cá nhân, không cần tính năng đăng nhập).
*   **Triết lý thiết kế**: Đơn giản, nhẹ, phản hồi nhanh (fast-response), không phụ thuộc vào server backend phức tạp. UI/UX trẻ trung, hiện đại, dễ tiếp cận.
*   **Ràng buộc kỹ thuật**: 
    *   Chạy trực tiếp trên máy tính cá nhân (Localhost).
    *   Xử lý file (Word, Excel, PPT) trực tiếp trên trình duyệt thông qua WebAssembly (WASM).
    *   Tận dụng skill `frontend-design` để tạo giao diện độc đáo.

## 2. Kiến trúc & Tech Stack (Dùng để xây dựng bộ khung)
*   **Frontend Core**: React + Vite + TypeScript.
*   **Styling**: Tailwind CSS (kết hợp shadcn/ui nếu cần).
*   **State Management**: Zustand (quản lý state toàn cục).
*   **Lưu trữ dữ liệu (Local)**: IndexedDB (dùng thư viện Dexie.js để lưu file và task) + LocalStorage cho settings.
*   **Cấu trúc thư mục dự kiến (Skeleton)**:
    *   `src/components/`: Các UI component dùng chung (Button, Modal, Layout).
    *   `src/features/`: Chứa code theo từng module (dashboard, calendar, ai-hub).
    *   `src/lib/`: Các hàm tiện ích (xử lý file, format ngày tháng).
    *   `src/store/`: Cấu hình Zustand.
    *   `src/types/`: Định nghĩa TypeScript interfaces.

---

## 3. Các Module Chức năng Chi tiết

### Module 1: Dashboard (Trang Tổng quan)
**Mục đích**: Cung cấp cái nhìn toàn cảnh về tiến độ, tài liệu và các task sắp tới.
**Yêu cầu chi tiết**:
*   **Widget Thống kê**: Biểu đồ (chart) thể hiện số lượng task hoàn thành/đang làm/quá hạn.
*   **Widget Lịch (Notation)**: Danh sách các sự kiện/KPI sắp diễn ra trong 3 ngày tới (lấy data từ Module 2).
*   **Widget Quản lý File**: Bảng danh sách file (`.docx`, `.xlsx`, `.pptx`, `.md`). Hỗ trợ sắp xếp theo tên/thời gian. Click vào file để mở trình xem/sửa inline.

### Module 2: Calendar & Task Management
**Mục đích**: Quản lý thời gian biểu, KPI và tiến độ.
**Yêu cầu chi tiết**:
*   **Giao diện**: Lịch dạng lưới (Month View) và Danh sách (Agenda View). Màu sắc pastel.
*   **Chi tiết Ngày**: Click vào ngày để mở panel chi tiết.
    *   **CRUD Task/KPI**: Thêm, sửa, xóa. Các trường: Tên, Mô tả, Deadline, Trạng thái.
    *   **Progress Bar**: Thanh tiến độ % hoàn thành.
    *   **Đính kèm File**: Kéo thả file vào task và xem/sửa trực tiếp.

### Module 3: AI Document Hub (Trợ lý Tài liệu AI)
**Mục đích**: Tự động hóa việc viết báo cáo, giáo án từ tài liệu thô.
**Yêu cầu chi tiết**:
*   **Upload & Parse**: Tải lên `.docx` hoặc `.md`. Hệ thống tự động parse sang Markdown để tiết kiệm token.
*   **Xử lý**: Gọi API AI (OpenCode/Mistral) để đọc file và sinh ra "Báo cáo thực tập" hoặc "Giáo án" theo form chuẩn.
*   **Kết xuất**: Nút "Xuất báo cáo" tạo file `.docx` chuẩn form và tải về máy.

---

## 4. Yêu cầu Phi chức năng
*   **Hiệu năng**: Giao diện phản hồi < 200ms. Không giật lag.
*   **Bảo mật**: Dữ liệu lưu 100% tại IndexedDB của trình duyệt.
*   **UI/UX**: Responsive, Dark/Light mode, tuân thủ skill `frontend-design`.

## 5. Ngoài phạm vi (Out of Scope)
*   Không có tính năng đăng nhập/xác thực.
*   Không đồng bộ cloud đa thiết bị ở phiên bản 1.0.
*   Không hỗ trợ chỉnh sửa video/âm thanh.