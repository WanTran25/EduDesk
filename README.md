# EduDesk Local

Ứng dụng web cá nhân (local-first) cho việc học nghiệp vụ sư phạm và quản lý công việc thực tập.

Đặc tả đầy đủ: [`specs/edu-desk-spec.md`](specs/edu-desk-spec.md).

## Trạng thái hiện tại

Bước 1: **khung dự án**. Đã có cấu trúc thư mục, layout với sidebar điều hướng và ba trang trống cho từng module. Chưa có logic nghiệp vụ, chưa kết nối IndexedDB hay API AI.

## Stack

- React 19 + Vite 8 + TypeScript
- Tailwind CSS 4 (qua `@tailwindcss/vite`)
- React Router 7
- Zustand 5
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
├── components/          # UI dùng chung: Layout, Sidebar, PageHeader, icons...
├── features/
│   ├── dashboard/       # Module 1 - trang tổng quan
│   ├── calendar/        # Module 2 - lịch & công việc
│   └── ai-hub/          # Module 3 - trợ lý tài liệu AI
├── lib/                 # Tiện ích: xử lý file, format ngày tháng (chưa có)
├── store/               # Zustand store (hiện chỉ có uiStore)
└── types/               # Interface dùng chung (chưa có)
```

Alias `@/*` trỏ tới `src/*` (khai báo ở `vite.config.ts` và `tsconfig.app.json`).

## Ghi chú thiết kế

Giao diện lấy chất liệu từ một góc học tập: sidebar là tấm bảng xanh của lớp học, vùng nội dung là giấy vở ô ly mờ. Font dùng Be Vietnam Pro (UI) và Lora (tiêu đề). Token màu nằm trong `src/index.css`, đã khai báo sẵn bảng màu tối cho dark mode nhưng chưa bật công tắc chuyển theme.

## Bước tiếp theo

1. Theme sáng/tối + lưu setting vào LocalStorage.
2. Định nghĩa interface trong `src/types/`, dựng Dexie schema và store dữ liệu.
3. Widget dashboard, lịch tháng/agenda, luồng parse & xuất tài liệu.
