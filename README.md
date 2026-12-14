# EduDesk Local

Ứng dụng web cá nhân (local-first) cho việc học nghiệp vụ sư phạm và quản lý công việc thực tập.

Đặc tả đầy đủ: [`specs/edu-desk-spec.md`](specs/edu-desk-spec.md).

## Trạng thái hiện tại

Bước 2: **lớp nền dữ liệu**. Đã có:
- Kiểu dữ liệu đầy đủ cho Task/KPI, CalendarEvent, tài liệu (docx/xlsx/pptx/md) và view model Dashboard.
- Cơ sở dữ liệu IndexedDB bằng Dexie với schema v1 và các index sắp xếp.
- Theme sáng/tối/hệ thống, lưu vào localStorage, không nháy khi tải trang.
- Khung giao diện với sidebar điều hướng và ba trang trống.

Chưa có CRUD UI, chưa gọi API AI.

## Stack

- React 19 + Vite 8 + TypeScript
- Tailwind CSS 4 (qua `@tailwindcss/vite`)
- React Router 7
- Zustand 5
- Dexie 4 + dexie-react-hooks (`useLiveQuery`)
- Oxlint (lint mặc định của template Vite)

## Chạy dự án

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + build production
npm run preview  # xem bản build
npm run lint
```

## Cấu trúc thư mục

```
src/
├── components/          # UI dùng chung: Layout, Sidebar, ThemeToggle, PageHeader, icons...
├── features/
│   ├── dashboard/       # Module 1 - trang tổng quan
│   ├── calendar/        # Module 2 - lịch & công việc
│   └── ai-hub/          # Module 3 - trợ lý tài liệu AI
├── lib/
│   └── db.ts            # Dexie: schema, index, truy vấn hay dùng
├── store/
│   └── uiStore.ts       # Zustand: sidebar + theme (persist localStorage)
└── types/
    └── index.ts         # Toàn bộ interface domain và view model
```

Alias `@/*` trỏ tới `src/*` (khai báo ở `vite.config.ts` và `tsconfig.app.json`).

## Lớp dữ liệu

- DB tên `edudesk`, version 1. Bảng: `tasks`, `events`, `documents`, `documentBlobs`.
- `documents` chỉ chứa metadata; nội dung file (`Blob`) nằm ở `documentBlobs` để bảng tài liệu không phải tải hàng chục MB.
- Index chính:
  - `tasks`: `status`, `type`, `category`, `dueDate`, `startDate`, `updatedAt`, `*attachmentIds`, `*tags`
  - `events`: `date`, `type`, `taskId`, `updatedAt`
  - `documents`: `name`, `kind`, `createdAt`, `updatedAt`, `lastOpenedAt`, `*taskIds`, `*tags`
- Helper có sẵn trong `src/lib/db.ts`: `tasksDueBetween`, `eventsBetween`, `listDocuments`.
- Đọc dữ liệu reactive bằng `useLiveQuery` từ `dexie-react-hooks`; không copy dữ liệu domain vào Zustand.

## Theme

- Ba lựa chọn: `Sáng`, `Tối`, `Hệ thống`; nút chuyển nằm ở chân sidebar.
- Khoá localStorage: `edudesk.ui` (Zustand persist, chỉ lưu `theme`).
- Theme áp lên `<html data-theme="light|dark">`; token màu khai báo trong `src/index.css` dưới `:root` và `[data-theme='dark']`.
- Khi chọn `Hệ thống`, app theo dõi `prefers-color-scheme` và đổi ngay khi OS đổi.
- `index.html` có script nhỏ áp theme trước lần paint đầu để tránh nháy nền sáng.

## Ghi chú thiết kế

Giao diện lấy chất liệu từ một góc học tập: sidebar là tấm bảng xanh của lớp học, vùng nội dung là giấy vở ô ly mờ. Font dùng Be Vietnam Pro (UI) và Lora (tiêu đề). Token màu nằm trong `src/index.css`.

## Bước tiếp theo

1. Widget dashboard: stats, biểu đồ donut, widget "Sắp tới" (đọc Dexie qua `useLiveQuery`).
2. Calendar: lưới tháng/agenda, CRUD task & event, quy tắc status ↔ progress.
3. Trình xem/sửa file inline và luồng parse & xuất tài liệu ở AI Hub.
