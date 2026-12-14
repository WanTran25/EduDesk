# ĐẶC TẢ CHI TIẾT — MODULE 01: DASHBOARD

## 0. Thông tin tài liệu

| Trường | Giá trị |
| --- | --- |
| Tên module | Dashboard (Trang tổng quan) |
| Mã module | `01` |
| Phiên bản | `0.1` — Draft, chờ duyệt |
| Tài liệu gốc | `specs/edu-desk-spec.md` — §3 Module 1 |
| Tech stack | React + Vite + TypeScript, Tailwind CSS, Zustand, Dexie.js |
| Người dùng | 1 người, chạy localhost, không đăng nhập |
| Phụ thuộc module | Module 02 (Calendar) — nguồn dữ liệu Task/Event |

---

## 1. Mục tiêu & phạm vi

### 1.1 Mục tiêu
Dashboard là màn hình mặc định khi mở app, trả lời nhanh 3 câu hỏi trong vòng 5 giây:

1. **Hôm nay tôi có gì?** → danh sách sự kiện/KPI trong 3 ngày tới.
2. **Tiến độ của tôi đang thế nào?** → thống kê task hoàn thành / đang làm / quá hạn.
3. **Tài liệu của tôi ở đâu?** → bảng file, mở và xem/sửa trực tiếp trên trình duyệt.

### 1.2 Trong phạm vi (v1.0)
- Widget thống kê + biểu đồ donut trạng thái task.
- Widget "Sắp tới" lấy dữ liệu từ Module 02 (3 ngày tới).
- Widget quản lý file: bảng danh sách, sắp xếp, tìm kiếm, lọc theo loại.
- Trình xem/sửa file inline (tối thiểu `.md` sửa được; Office xem được — xem §9.6).
- Empty state, skeleton loading, dark/light mode, responsive.

### 1.3 Ngoài phạm vi (v1.0)
- Không có widget kéo-thả sắp xếp (drag-to-rearrange).
- Không có thống kê theo tuần/tháng (chart chỉ phản ánh trạng thái hiện tại).
- Không đồng bộ cloud, không đa người dùng.
- Không upload file từ Dashboard nếu file đó không gắn với task nào (P1 — xem §17).

---

## 2. Vị trí & điều hướng

- **Route**: `/` (index route), nằm trong `AppShell`.
- **Layout**: sidebar trái (Dashboard, Calendar, AI Hub, Settings) + vùng nội dung cuộn dọc.
- **Điều hướng ra ngoài**:
  - Click một item "Sắp tới" → `/calendar?date=YYYY-MM-DD` (mở sẵn Day Detail Panel của Calendar).
  - Click "Xem tất cả" → `/calendar`.
  - Click file → mở `FileViewerDialog` (modal, không đổi route).
- **Query param không bắt buộc**: `?view=files` để cuộn tới widget file (dùng cho deep-link từ AI Hub sau này).

---

## 3. Quy ước chung

| Quy ước | Giá trị |
| --- | --- |
| Ngôn ngữ UI | Tiếng Việt, sentence case (không ALL CAPS cho nhãn) |
| Định dạng ngày hiển thị | `dd/MM/yyyy`, thứ trong tuần viết tắt `T2…CN` |
| Định dạng giờ | `HH:mm` (24h) |
| Lưu ngày | `ISODate` = `"YYYY-MM-DD"` (giờ địa phương, không timezone) |
| Lưu thời điểm | `ISODateTime` = chuỗi ISO 8601 đầy đủ |
| ID | `crypto.randomUUID()` (uuid v4) |
| Tuần bắt đầu | Thứ Hai |
| Tìm kiếm | Không phân biệt hoa/thường, **bỏ dấu tiếng Việt** (normalize NFD + xóa combining marks) |
| Số liệu | Dùng `font-variant-numeric: tabular-nums` để không nhảy layout |

---

## 4. Mô hình dữ liệu dùng chung (canonical)

> Đây là nguồn chuẩn cho toàn app. File thực tế: `src/types/common.ts`, `src/types/task.ts`, `src/types/event.ts`, `src/types/document.ts`.

### 4.1 Kiểu cơ bản

```ts
// src/types/common.ts
export type ID = string;
export type ISODate = string;       // "2026-12-12"
export type ISODateTime = string;   // "2026-12-12T14:30:00.000Z"

export type PastelTone =
  | 'mint' | 'lilac' | 'peach' | 'sky' | 'butter' | 'rose';

export type SortDirection = 'asc' | 'desc';
```

### 4.2 Task / KPI (Module 02 sở hữu, Dashboard chỉ đọc)

```ts
// src/types/task.ts
export type TaskType = 'task' | 'kpi';
export type TaskStatus = 'todo' | 'in_progress' | 'done'; // "overdue" là trạng thái SUY RA, không lưu

export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskCategory =
  | 'lesson-plan'   // Giáo án
  | 'report'        // Báo cáo
  | 'observation'   // Dự giờ
  | 'meeting'       // Họp
  | 'admin'         // Hành chính
  | 'personal';     // Cá nhân

export interface Task {
  id: ID;
  title: string;
  description: string;          // "" nếu không có
  type: TaskType;
  status: TaskStatus;
  progress: number;             // 0..100, số nguyên
  priority: TaskPriority;
  category: TaskCategory;

  startDate: ISODate | null;
  dueDate: ISODate | null;      // ngày đến hạn (dùng để index + query lịch)
  dueTime: string | null;       // "14:30", null = cả ngày

  completedAt: ISODateTime | null;
  attachmentIds: ID[];          // trỏ tới DocumentMeta.id
  tags: string[];

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
```

### 4.3 Sự kiện lịch (Module 02 sở hữu)

```ts
// src/types/event.ts
export type EventType = 'meeting' | 'exam' | 'deadline' | 'reminder' | 'other';

export interface CalendarEvent {
  id: ID;
  title: string;
  description: string;
  date: ISODate;
  allDay: boolean;
  startTime: string | null;     // "08:00"
  endTime: string | null;       // "09:30"
  type: EventType;
  taskId: ID | null;            // liên kết tuỳ chọn tới Task
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
```

### 4.4 Tài liệu & blob

> Tách metadata khỏi blob để bảng file không phải load hàng chục MB khi render.

```ts
// src/types/document.ts
export type FileKind = 'docx' | 'xlsx' | 'pptx' | 'md';

export interface DocumentMeta {
  id: ID;
  name: string;                 // tên hiển thị, vd "Giáo án Toán 4"
  fileName: string;             // tên file gốc, vd "giao-an-toan-4.docx"
  kind: FileKind;
  mimeType: string;
  size: number;                 // bytes
  taskIds: ID[];                // task đang đính kèm file này
  tags: string[];

  createdAt: ISODateTime;
  updatedAt: ISODateTime;
  lastOpenedAt: ISODateTime | null;
}

export interface DocumentBlob {
  id: ID;                       // = DocumentMeta.id
  blob: Blob;                   // nội dung nhị phân, lưu nguyên trong IndexedDB
}
```

---

## 5. View model riêng của Dashboard

```ts
// src/features/dashboard/types.ts
import type { ID, ISODate, TaskCategory, TaskPriority, TaskStatus, FileKind, SortDirection } from '@/types/common';

export interface TaskStats {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  overdue: number;          // done KHÔNG bao giờ bị tính overdue
  completionRate: number;   // 0..100, làm tròn
}

export interface UpcomingItem {
  id: ID;                   // taskId hoặc eventId
  kind: 'task' | 'event';
  title: string;
  date: ISODate;
  time: string | null;      // null = cả ngày
  taskStatus: TaskStatus | null;
  progress: number | null;  // chỉ task
  category: TaskCategory | null;
  priority: TaskPriority | null;
  isOverdue: boolean;
}

export type FileSortField = 'name' | 'updatedAt' | 'size' | 'kind';

export interface FileSort {
  field: FileSortField;
  direction: SortDirection;
}
```

**Quy tắc tính `overdue`** (dùng chung toàn app, đặt tại `src/lib/task.ts`):

```ts
export function isTaskOverdue(task: Task, now = new Date()): boolean {
  if (task.status === 'done' || !task.dueDate) return false;
  const due = task.dueTime
    ? new Date(`${task.dueDate}T${task.dueTime}:00`)
    : new Date(`${task.dueDate}T23:59:59`);
  return now.getTime() > due.getTime();
}
```

---

## 6. Lưu trữ & truy vấn

### 6.1 Dexie schema

```ts
// src/lib/db.ts
import Dexie, { type Table } from 'dexie';
import type { Task, CalendarEvent, DocumentMeta, DocumentBlob } from '@/types';

export class EduDeskDB extends Dexie {
  tasks!: Table<Task, string>;
  events!: Table<CalendarEvent, string>;
  documents!: Table<DocumentMeta, string>;
  documentBlobs!: Table<DocumentBlob, string>;

  constructor() {
    super('edudesk');
    this.version(1).stores({
      tasks: 'id, status, type, category, dueDate, startDate, updatedAt, *attachmentIds, *tags',
      events: 'id, date, type, taskId, updatedAt',
      documents: 'id, name, kind, updatedAt, createdAt, lastOpenedAt, *taskIds, *tags',
      documentBlobs: 'id',
    });
  }
}

export const db = new EduDeskDB();
```

### 6.2 Repository contract (Dashboard dùng)

```ts
// src/features/dashboard/api.ts
export interface DashboardQueries {
  getStats(now?: Date): Promise<TaskStats>;
  getUpcoming(from: ISODate, days: number): Promise<UpcomingItem[]>; // 3 ngày
  getDocuments(): Promise<DocumentMeta[]>;                          // KHÔNG kèm blob
  getDocumentBlob(id: ID): Promise<Blob | null>;
  deleteDocument(id: ID): Promise<void>;                            // xoá cả meta + blob + gỡ khỏi task
}
```

**Hàm thuần (pure), dễ test:**

```ts
// src/features/dashboard/lib/stats.ts
export function computeTaskStats(tasks: Task[], now?: Date): TaskStats;

// src/features/dashboard/lib/upcoming.ts
export function buildUpcoming(
  tasks: Task[],
  events: CalendarEvent[],
  fromDate: ISODate,
  days: number,           // mặc định 3
): UpcomingItem[];
```

Quy tắc `buildUpcoming`:
- Khoảng thời gian: từ `00:00` hôm nay đến hết ngày `today + (days - 1)`.
- Bỏ task `done`; bỏ event không nằm trong khoảng.
- Sắp xếp tăng dần theo `date`, rồi `time` (item cả ngày đứng đầu ngày), rồi `priority` (high → low).
- Task quá hạn **không** nằm trong 3 ngày tới (đã có thẻ "Quá hạn"); P1 có thể thêm nhóm "Quá hạn" ở đầu widget (xem §17).

### 6.3 Đọc dữ liệu reactive

Dùng `dexie-react-hooks` + `useLiveQuery` để Dashboard tự cập nhật khi Calendar ghi dữ liệu:

```ts
// src/features/dashboard/hooks/useTaskStats.ts
export function useTaskStats(): { data: TaskStats | undefined; isLoading: boolean } {
  const data = useLiveQuery(() => db.tasks.toArray().then(t => computeTaskStats(t)), []);
  return { data, isLoading: data === undefined };
}
```

> Quy mô dữ liệu cá nhân (vài trăm task) → `toArray()` chấp nhận được. Nếu vượt ~5.000 task, chuyển sang đếm bằng index `.where('status')`.

---

## 7. State management

**Nguyên tắc**: dữ liệu domain đọc qua Dexie `liveQuery`; Zustand chỉ giữ **UI state** (sắp xếp, tìm kiếm, modal nào đang mở). Tránh copy dữ liệu domain vào 2 nơi.

```ts
// src/store/dashboardStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface DashboardUIStore {
  fileSort: FileSort;                  // mặc định { field: 'updatedAt', direction: 'desc' }
  fileSearch: string;
  fileKindFilter: FileKind | 'all';
  viewerDocumentId: ID | null;
  isViewerOpen: boolean;

  setFileSort(sort: FileSort): void;
  setFileSearch(value: string): void;
  setFileKindFilter(kind: FileKind | 'all'): void;
  openViewer(id: ID): void;
  closeViewer(): void;
  resetFileFilters(): void;
}

export const useDashboardStore = create<DashboardUIStore>()(
  persist(
    (set) => ({
      fileSort: { field: 'updatedAt', direction: 'desc' },
      fileSearch: '',
      fileKindFilter: 'all',
      viewerDocumentId: null,
      isViewerOpen: false,
      // ...actions
    }),
    {
      name: 'edudesk.dashboard.ui',
      partialize: (s) => ({ fileSort: s.fileSort, fileKindFilter: s.fileKindFilter }),
    },
  ),
);
```

| Loại state | Nơi lưu | Ví dụ |
| --- | --- | --- |
| Domain data | Dexie + `useLiveQuery` | tasks, events, documents |
| UI state | Zustand (+ persist) | sort, search, filter, modal |
| Theme | Zustand settings store + `localStorage` | `light` / `dark` / `system` |

---

## 8. Cây component

```
DashboardPage
├─ DashboardGreeting                 (lời chào + ngày hôm nay + nút "Thêm việc")
├─ StatsStrip
│  └─ StatCard × 4                   (Hoàn thành, Đang làm, Quá hạn, Tỷ lệ)
├─ TaskProgressCard
│  ├─ TaskStatusChart                (SVG donut, tự vẽ)
│  └─ ChartLegend                    (số lượng + màu, click để lọc)
├─ UpcomingCard
│  ├─ UpcomingGroupLabel             ("Hôm nay", "Ngày mai", "13/12")
│  ├─ UpcomingItemRow × N
│  └─ UpcomingEmptyState
├─ FileLibraryCard
│  ├─ FileSearchInput
│  ├─ FileKindFilterTabs
│  ├─ FileTable
│  │  ├─ FileTableHeader             (sort toggle)
│  │  └─ FileRow × N                 (desktop) / FileCard × N (mobile)
│  ├─ FileEmptyState
│  └─ FileTableSkeleton
├─ FileViewerDialog                  (shared, portal)
│  ├─ ViewerHeader
│  ├─ MarkdownEditor | OfficeViewer
│  └─ ViewerFooter
└─ ConfirmDialog                     (shared)
```

### Bảng component & trách nhiệm

| # | Component | File dự kiến | Trách nhiệm |
| --- | --- | --- | --- |
| 1 | `DashboardPage` | `features/dashboard/DashboardPage.tsx` | Ghép widget, điều phối hook, xử lý deep-link |
| 2 | `DashboardGreeting` | `.../components/DashboardGreeting.tsx` | Lời chào theo giờ, ngày, nút thêm việc nhanh |
| 3 | `StatsStrip` | `.../components/StatsStrip.tsx` | Bố cục 4 thẻ, responsive |
| 4 | `StatCard` | `.../components/StatCard.tsx` | 1 chỉ số + icon + tone màu |
| 5 | `TaskProgressCard` | `.../components/TaskProgressCard.tsx` | Khung chart, legend, trạng thái rỗng |
| 6 | `TaskStatusChart` | `.../components/TaskStatusChart.tsx` | SVG donut, a11y, animation |
| 7 | `ChartLegend` | `.../components/ChartLegend.tsx` | Danh sách màu + số lượng |
| 8 | `UpcomingCard` | `.../components/UpcomingCard.tsx` | Nhóm theo ngày, danh sách, empty |
| 9 | `UpcomingItemRow` | `.../components/UpcomingItemRow.tsx` | 1 dòng sự kiện/KPI |
| 10 | `FileLibraryCard` | `.../components/FileLibraryCard.tsx` | Search, filter, sort, bảng |
| 11 | `FileTable` | `.../components/FileTable.tsx` | Header sort, rows, responsive |
| 12 | `FileRow` | `.../components/FileRow.tsx` | Metadata file, action mở/xoá |
| 13 | `FileKindIcon` | `components/file/FileKindIcon.tsx` | Icon + màu theo loại file |
| 14 | `FileViewerDialog` | `components/file/FileViewerDialog.tsx` | Xem/sửa inline, lưu blob |
| 15 | `MarkdownEditor` | `components/file/MarkdownEditor.tsx` | Split-pane md, autosave |
| 16 | `OfficeViewer` | `components/file/OfficeViewer.tsx` | Render docx/xlsx/pptx |
| 17 | `ProgressBar` | `components/ui/ProgressBar.tsx` | Thanh tiến độ dùng chung |
| 18 | `ConfirmDialog` | `components/ui/ConfirmDialog.tsx` | Xác nhận xoá |
| 19 | `Skeleton` | `components/ui/Skeleton.tsx` | Khung chờ |
| 20 | `Toast` | `components/ui/Toast.tsx` | Thông báo lưu/xoá/lỗi |

---

## 9. Đặc tả chi tiết component

### 9.1 `DashboardGreeting`

```ts
interface DashboardGreetingProps {
  displayName: string;          // từ settings, mặc định "bạn"
  today: Date;
  onQuickAddTask: () => void;   // mở TaskFormDialog (shared)
}
```

- Lời chào theo giờ: `< 11h` "Chào buổi sáng", `11–17h` "Chào buổi chiều", còn lại "Chào buổi tối".
- Dòng phụ: "Hôm nay, Thứ Sáu 12/12/2026".
- Nếu có task đến hạn hôm nay: "Bạn có **3 việc** đến hạn hôm nay" (chữ đậm cho số, không dùng eyebrow label).
- Nút chính: "Thêm việc" (mở form, `defaultDate = today`).

### 9.2 `StatsStrip` + `StatCard`

```ts
interface StatCardProps {
  label: string;                // "Hoàn thành"
  value: number | string;
  tone: PastelTone;
  icon: LucideIcon;
  hint?: string;                // "trong 24 việc"
  onClick?: () => void;         // điều hướng Calendar kèm filter
}
```

| Thẻ | Giá trị | Tone | Hint |
| --- | --- | --- | --- |
| Hoàn thành | `stats.done` | `mint` | "trong {total} việc" |
| Đang làm | `stats.inProgress` | `lilac` | "{todo} việc chưa bắt đầu" |
| Quá hạn | `stats.overdue` | `peach` | Ẩn nếu 0; nếu > 0 hiện "cần xử lý sớm" |
| Tỷ lệ hoàn thành | `{stats.completionRate}%` | `sky` | kèm `ProgressBar` nhỏ |

- Thẻ là `<button>` khi có `onClick`, ngược lại là `<div>`.
- Số dùng `text-3xl font-display tabular-nums`; nhãn `text-sm text-ink-soft`.
- Mobile: 2×2 grid; desktop: 4 cột.

### 9.3 `TaskProgressCard` + `TaskStatusChart`

```ts
interface TaskProgressCardProps {
  stats: TaskStats;
  isLoading: boolean;
  onSegmentClick?: (status: TaskStatus | 'overdue') => void;
}

interface TaskStatusChartProps {
  stats: TaskStats;
  size?: number;                // mặc định 180
  onSegmentClick?: (segment: TaskStatus | 'overdue') => void;
}
```

- **Donut tự vẽ bằng SVG** (không thêm thư viện chart): 4 cung theo thứ tự `done (mint) → inProgress (lilac) → overdue (peach) → todo (sky)`. Tổng độ dài cung theo `total`.
- Tâm donut: `completionRate%` + chữ nhỏ "hoàn thành".
- `total === 0`: hiện vòng xám + "Chưa có việc nào" + nút "Thêm việc đầu tiên".
- Legend: chấm màu + nhãn + số lượng, mỗi dòng cao 32px, click = filter (P1).
- A11y: `role="img"` + `aria-label` tóm tắt "24 việc hoàn thành, 7 đang làm, 2 quá hạn".
- Animation: cung vẽ dần 400ms khi mount; tôn trọng `prefers-reduced-motion`.
- Dark mode: giữ pastel nhưng tăng độ tương phản chữ legend.

### 9.4 `UpcomingCard` + `UpcomingItemRow`

```ts
interface UpcomingCardProps {
  items: UpcomingItem[];
  isLoading: boolean;
  onItemClick: (item: UpcomingItem) => void;
  onViewAll: () => void;
  onCreateTask: () => void;
}

interface UpcomingItemRowProps {
  item: UpcomingItem;
  onOpen: (item: UpcomingItem) => void;
}
```

- Tiêu đề: "Sắp tới" + phụ đề "3 ngày tới".
- Nhóm theo ngày với nhãn tương đối: `Hôm nay`, `Ngày mai`, sau đó `Thứ Bảy, 13/12`.
- **Đây là điểm nhấn thị giác của Dashboard**: danh sách dạng *time rail* — một đường dọc mảnh bên trái, mỗi item là một chấm pastel; giờ nằm trong cột hẹp bên trái chấm.
- Item task: chấm màu theo category; title; dòng meta: chip category + `ProgressBar` mini + `progress%`.
- Item event: icon theo `EventType`, giờ `HH:mm` hoặc "Cả ngày", không có progress.
- Quá hạn (nếu bật P1): nhãn "Quá hạn" màu `peach-ink`, không dùng màu đỏ chói.
- Click item → `onItemClick` → `/calendar?date=...`.
- Empty state: minh hoạ nhẹ + "3 ngày tới đang trống" + nút "Thêm việc".
- Tối đa hiển thị 8 item; vượt → "Xem tất cả" ở chân card.
- Skeleton: 3 dòng shimmer khi `isLoading`.

### 9.5 `FileLibraryCard` + `FileTable`

```ts
interface FileLibraryCardProps {
  documents: DocumentMeta[];
  isLoading: boolean;
  sort: FileSort;
  search: string;
  kindFilter: FileKind | 'all';
  onSortChange: (sort: FileSort) => void;
  onSearchChange: (value: string) => void;
  onKindFilterChange: (kind: FileKind | 'all') => void;
  onOpen: (id: ID) => void;
  onDelete: (id: ID) => void;
}

interface FileTableProps {
  documents: DocumentMeta[];
  sort: FileSort;
  onSortChange: (sort: FileSort) => void;
  onOpen: (id: ID) => void;
  onDelete: (id: ID) => void;
}
```

**Cột bảng (desktop):**

| Cột | Nội dung | Sort được |
| --- | --- | --- |
| Tên | icon loại file + `name` + `fileName` (mờ) | ✓ theo `name` |
| Loại | chip `DOCX/XLSX/PPTX/MD` (màu theo kind) | ✓ |
| Kích thước | `1,2 MB` (định dạng vi-VN) | ✓ |
| Cập nhật | `12/12/2026 14:30` + nhãn "Hôm nay" nếu cùng ngày | ✓ (mặc định, giảm dần) |
| Hành động | "Mở" + menu `…` (Tải xuống, Xoá) | — |

- Header sort: click đổi `asc/desc`, hiện mũi tên; chỉ 1 cột active tại một thời điểm.
- Search: debounce 200ms, bỏ dấu; placeholder "Tìm theo tên file…".
- Filter tabs: `Tất cả · Word · Excel · Slide · Markdown` dạng chip cuộn ngang trên mobile.
- Xoá: mở `ConfirmDialog` — "Xoá 'Giáo án Toán 4'? File sẽ bị gỡ khỏi mọi việc đang đính kèm." Nút "Xoá file" (destructive) / "Giữ lại".
- Mobile: chuyển thành danh sách card 2 dòng (tên + meta), action "Mở".
- Bảng dùng `<table>` thật, có `aria-sort` trên header.
- Empty state phân biệt:
  - Chưa có file nào: "Chưa có tài liệu nào. File bạn đính kèm vào việc sẽ xuất hiện ở đây."
  - Không khớp filter: "Không tìm thấy file khớp '…'." + nút "Xoá bộ lọc".

### 9.6 `FileViewerDialog`

```ts
interface FileViewerDialogProps {
  documentId: ID | null;
  open: boolean;
  mode: 'view' | 'edit';
  onOpenChange: (open: boolean) => void;
  onSaved?: (doc: DocumentMeta) => void;
}
```

Hành vi theo loại file:

| Kind | Xem (v1) | Sửa (v1) | Ghi chú kỹ thuật |
| --- | --- | --- | --- |
| `md` | ✓ render markdown | ✓ split-pane textarea + preview | `react-markdown` + `remark-gfm`; autosave 800ms hoặc nút "Lưu" |
| `xlsx` | ✓ bảng sheet, chọn sheet | ✓ P1 — sửa ô, thêm/xoá dòng | `xlsx` (SheetJS) chạy client |
| `docx` | ✓ render tài liệu | △ P1 — chỉ sửa text đơn giản | `docx-preview` để xem; `docx`/`mammoth` để xử lý |
| `pptx` | ✓ render slide | ✗ (chỉ xem) | `pptxjs` hoặc chuyển slide → ảnh; xuất bằng `PptxGenJS` |

- Modal full-screen trên mobile, `max-w-5xl` trên desktop. Header: icon + tên file + nút "Lưu" (chỉ khi dirty), "Tải xuống", "Đóng".
- Blob chỉ load khi mở: `getDocumentBlob(id)`.
- Khi lưu: tạo Blob mới → `db.documentBlobs.put({ id, blob })` + cập nhật `size`, `updatedAt` → toast "Đã lưu".
- `lastOpenedAt` cập nhật khi mở (debounce 1 phút để không ghi liên tục).
- Lỗi parse file → khung lỗi: "Không đọc được file này. File có thể bị hỏng hoặc dùng định dạng cũ." + "Tải xuống" làm fallback.
- Keyboard: `Esc` đóng (nếu chưa dirty) / hỏi xác nhận nếu dirty; focus trap.
- **Quyết định cần duyệt**: mức độ sửa Office ở v1 (xem §17).

### 9.7 Component dùng chung

- `ProgressBar`: props `{ value: number; tone?: PastelTone; size?: 'sm'|'md'; showLabel?: boolean; ariaLabel?: string }`. Animation width 200ms, `role="progressbar"` + `aria-valuenow`.
- `ConfirmDialog`: props `{ open, title, description, confirmLabel, cancelLabel, tone?: 'danger'|'default', onConfirm, onOpenChange }`.
- `Toast`: hàng đợi tối đa 3, tự ẩn 4s, có `aria-live="polite"`.

---

## 10. Wireframe & layout

### 10.1 Desktop (≥ 1024px) — grid 12 cột, gutter 24px, max-width 1280px

```
┌───────────────────────────────────────────────────────────────────────┐
│ Chào buổi sáng, Minh                       Hôm nay, Thứ Sáu 12/12    │
│ Bạn có 3 việc đến hạn hôm nay                          [+ Thêm việc]  │
├──────────────┬──────────────┬──────────────┬──────────────────────────┤
│ Hoàn thành   │ Đang làm     │ Quá hạn      │ Tỷ lệ hoàn thành         │
│      24      │       7      │      2       │  68%  ▓▓▓▓▓▓▓░░░         │
│ trong 35 việc│ 4 chưa bắt đầu│ cần xử lý sớm│                          │
├───────────────────────────────┬───────────────────────────────────────┤
│ Tiến độ công việc             │ Sắp tới · 3 ngày tới                  │
│                               │                                       │
│        ╭───────────╮          │  Hôm nay                              │
│       │    68%     │          │  14:00 ● Họp tổ chuyên môn            │
│       │ hoàn thành │          │        Họp · 0%                       │
│        ╰───────────╯          │  Ngày mai                             │
│                               │  —     ● Giáo án Toán 4               │
│  ● Hoàn thành      24         │        Giáo án · ▓▓▓▓▓░░ 60%          │
│  ● Đang làm         7         │  08:00 ● Kiểm tra giữa kỳ             │
│  ● Quá hạn          2         │                                       │
│  ● Chưa bắt đầu     4         │                           Xem tất cả  │
├───────────────────────────────┴───────────────────────────────────────┤
│ Tài liệu của bạn                                                      │
│ [Tìm theo tên file…]   [Tất cả] [Word] [Excel] [Slide] [Markdown]     │
│ ┌───────────────────────────────────────────────────────────────────┐ │
│ │ Tên                       Loại   Kích thước  Cập nhật      │      │ │
│ │ 📄 Giáo án Toán 4         DOCX   1,2 MB      12/12 14:30   │ Mở ▾ │ │
│ │ 📊 Bảng điểm học kỳ I     XLSX   240 KB      Hôm nay      │ Mở ▾ │ │
│ │ 📝 Ghi chú dự giờ         MD     12 KB       11/12        │ Mở ▾ │ │
│ └───────────────────────────────────────────────────────────────────┘ │
└───────────────────────────────────────────────────────────────────────┘
```

### 10.2 Tablet (768–1023px)
- Stats: 2×2.
- Chart và Upcoming xếp dọc (chart 100%, upcoming 100%).
- Bảng file giữ dạng bảng nhưng ẩn cột "Kích thước".

### 10.3 Mobile (< 768px)
- Tất cả widget xếp dọc, full width.
- Stats: 2×2, giá trị `text-2xl`.
- Upcoming: giữ time rail nhưng giảm padding.
- Bảng file → card list.
- Nút "Thêm việc" thành FAB tròn ở góc dưới phải (chỉ ở Dashboard).

### 10.4 Nguyên tắc bố cục
- Nội dung **căn trái**, không căn giữa ngoại trừ số liệu trong donut.
- Khoảng cách dọc giữa widget: 24px; trong card: 16–20px.
- Không dùng shadow cho card — dùng `1px solid var(--line)` + nền `--surface` trên `--paper`.
- Chỉ dialog và FAB được dùng shadow.

---

## 11. Design direction & tokens

> Toàn bộ token đặt tại `src/styles/tokens.css`; Module 02 dùng lại.

### 11.1 Ý tưởng thị giác
"**Sổ tay học vụ hiện đại**": nền giấy lạnh (cool paper) thay vì kem ấm, chữ hiển thị có cá tính (Fraunces), pastel dịu làm mã màu cho *loại công việc* — không dùng gradient trang trí. Điểm nhấn duy nhất là **time rail** của widget "Sắp tới"; phần còn lại giữ yên tĩnh.

### 11.2 Color tokens

```css
:root {
  /* nền & chữ */
  --paper: #F6F7FB;
  --surface: #FFFFFF;
  --surface-2: #EEF0F7;
  --ink: #1B1F2E;
  --ink-soft: #5B6178;
  --line: #E3E6F0;

  --primary: #5F6FE8;
  --primary-hover: #4C5CD6;
  --on-primary: #FFFFFF;

  /* pastel — nền chip */
  --mint:   #C4EBDD;  --mint-ink:   #1F7359;
  --lilac:  #DED8FC;  --lilac-ink:  #5745B4;
  --peach:  #FFD9C9;  --peach-ink:  #B45B3C;
  --sky:    #D3E9FF;  --sky-ink:    #2C6EA6;
  --butter: #FFEEBE;  --butter-ink: #896310;
  --rose:   #FFD9E5;  --rose-ink:   #B04367;

  --focus-ring: #5F6FE8;
  --danger: #C4453E;

  /* hình dạng — cố ý khác cấp bậc */
  --radius-card: 20px;
  --radius-panel: 14px;
  --radius-control: 12px;
  --radius-chip: 999px;

  --shadow-dialog: 0 24px 64px -24px rgb(27 31 46 / 0.28);
}

[data-theme='dark'] {
  --paper: #12141C;
  --surface: #1A1D28;
  --surface-2: #232734;
  --ink: #ECEEF6;
  --ink-soft: #A2A9BF;
  --line: #2B3040;

  --primary: #8B97FF;
  --primary-hover: #A1ABFF;
  --on-primary: #12141C;

  --mint:   #20463C;  --mint-ink:   #9FE3CB;
  --lilac:  #302A52;  --lilac-ink:  #C9BEFF;
  --peach:  #4A2C22;  --peach-ink:  #FFC0A6;
  --sky:    #1D3448;  --sky-ink:    #A9D6FA;
  --butter: #453714;  --butter-ink: #F5D98A;
  --rose:   #472332;  --rose-ink:   #FFB7CE;

  --focus-ring: #8B97FF;
  --danger: #FF8A80;
}
```

**Ánh xạ pastel theo category** (dùng cả Dashboard và Calendar):

| Category | Tone |
| --- | --- |
| `lesson-plan` Giáo án | `mint` |
| `report` Báo cáo | `lilac` |
| `observation` Dự giờ | `sky` |
| `meeting` Họp | `peach` |
| `admin` Hành chính | `butter` |
| `personal` Cá nhân | `rose` |

Trạng thái chart: `done → mint`, `in_progress → lilac`, `overdue → peach`, `todo → sky`.

### 11.3 Typography

| Vai trò | Font | Ghi chú |
| --- | --- | --- |
| Display / số liệu lớn / tiêu đề widget | **Fraunces** (Google Fonts, subset `vietnamese`, weight 500–600) | Dùng `font-display`, letter-spacing -0.01em |
| Body / UI / nhãn | **Be Vietnam Pro** (subset `vietnamese`, 400/500/600) | Đọc tốt tiếng Việt, không phải font mặc định |
| Số trong bảng | Be Vietnam Pro + `tabular-nums` | Tránh nhảy cột |

Type scale: `12 / 14 / 16 / 20 / 26 / 34 / 44`. Line-height: body 1.55, heading 1.15. Độ dài dòng nội dung < 80 ký tự.

**Tránh**: nhãn ALL CAPS, eyebrow label trên mỗi widget, gradient wash, icon + chữ in hoa, dấu `·` nối meta một cách máy móc.

### 11.4 Chuyển động
- Một nhịp duy nhất khi tải trang: các widget fade + dịch lên 6px, stagger 40ms, tổng < 320ms.
- Donut vẽ 400ms.
- Hover row: đổi nền `--surface-2`, không scale.
- Tôn trọng `prefers-reduced-motion: reduce` → tắt toàn bộ.

---

## 12. Tương tác, trạng thái & edge cases

| Tình huống | Hành vi |
| --- | --- |
| Task hoàn thành nhưng có deadline quá khứ | Không tính overdue, tính vào `done` |
| Xoá task đang đính kèm file | File vẫn tồn tại (chỉ gỡ `taskIds`), Dashboard bảng file không đổi |
| Xoá file | Gỡ `id` khỏi mọi `Task.attachmentIds`, xoá meta + blob, cập nhật bảng ngay (liveQuery) |
| File trùng tên | Cho phép; định danh bằng `id`, hiển thị tên gốc nếu trùng |
| File > 50 MB | Chặn khi upload (Calendar) — Dashboard chỉ hiển thị |
| 0 task | Chart hiện empty + CTA; các stat card hiện `0` |
| 0 file | Empty state có hướng dẫn |
| Tên file rất dài | Cắt bằng `truncate` + `title` tooltip |
| Múi giờ | Dùng giờ hệ điều hành; không đổi UTC khi lưu `ISODate` |
| Mất IndexedDB / private mode | Banner trên cùng: "Trình duyệt không cho lưu dữ liệu. Chế độ ẩn danh có thể xoá dữ liệu khi đóng tab." |
| Lỗi đọc blob | Hiện lỗi trong dialog + nút tải xuống |

---

## 13. Validation

Dashboard chủ yếu **đọc**; validation nhập liệu nằm ở `TaskFormDialog` (shared với Calendar):

```ts
// src/lib/validators.ts
import { z } from 'zod';

export const taskFormSchema = z.object({
  title: z.string().trim().min(1, 'Nhập tên việc').max(120, 'Tên tối đa 120 ký tự'),
  description: z.string().max(2000, 'Mô tả tối đa 2.000 ký tự'),
  type: z.enum(['task', 'kpi']),
  status: z.enum(['todo', 'in_progress', 'done']),
  progress: z.number().int().min(0).max(100),
  priority: z.enum(['low', 'medium', 'high']),
  category: z.enum(['lesson-plan', 'report', 'observation', 'meeting', 'admin', 'personal']),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  dueTime: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  attachmentIds: z.array(z.string()).max(10).default([]),
}).refine(
  (v) => !v.startDate || !v.dueDate || v.startDate <= v.dueDate,
  { message: 'Hạn chót phải sau ngày bắt đầu', path: ['dueDate'] },
);
```

- File upload: chỉ nhận `.docx .xlsx .pptx .md`, mỗi file ≤ 50 MB, tối đa 10 file/task (kiểm tra ở Calendar).
- Search không tính là validation (không chặn nhập).

---

## 14. Hiệu năng & accessibility

### Hiệu năng
- List file không load blob; chỉ `getDocumentBlob` khi mở viewer.
- `useLiveQuery` thay vì polling.
- `React.memo` cho `FileRow`, `UpcomingItemRow`, `MonthDayCell` (Module 02).
- Search/sort tính trong `useMemo`; với < 2.000 file không cần virtualize.
- Route-level code splitting: `lazy(() => import('@/features/dashboard/DashboardPage'))`.
- Mục tiêu: tương tác < 200ms trên máy cá nhân; first paint skeleton ngay lập tức.

### Accessibility
- Mọi icon-only button có `aria-label`.
- Bảng có `<caption class="sr-only">`, `aria-sort`.
- Chart có text alternative đầy đủ.
- Focus ring 2px `--focus-ring`, offset 2px; không bao giờ `outline: none` mà không thay thế.
- Dialog dùng `role="dialog" aria-modal="true"`, focus trap, trả focus về nút mở.
- Toast `aria-live="polite"`; lỗi form `aria-describedby` + `aria-invalid`.
- Tương phản chữ ≥ 4.5:1 (kiểm tra cả pastel-ink trên pastel).

---

## 15. Acceptance criteria

- [ ] Route `/` render trong `AppShell`, có skeleton trước khi có dữ liệu.
- [ ] 4 stat card đúng số liệu; `overdue` loại trừ task `done`; `completionRate` làm tròn đúng.
- [ ] Donut hiển thị đúng tỷ lệ 4 phần, có nhãn a11y, đúng màu token ở cả light/dark.
- [ ] Widget "Sắp tới" chỉ lấy hôm nay → +2 ngày, bỏ task done, sắp xếp đúng, nhóm nhãn đúng.
- [ ] Click item "Sắp tới" mở `/calendar?date=…` và Calendar mở panel ngày đó.
- [ ] Bảng file sắp xếp được theo tên/thời gian/kích thước/loại; tìm kiếm bỏ dấu; lọc theo loại.
- [ ] Click file mở viewer; file `.md` sửa và lưu được vào IndexedDB; thời gian lưu < 1s với file < 1 MB.
- [ ] Xoá file có xác nhận, gỡ khỏi task, blob bị xoá.
- [ ] Empty state cho cả 3 widget.
- [ ] Responsive 3 breakpoint; mobile dùng card list.
- [ ] Keyboard: mở file bằng Enter, đóng dialog bằng Esc, sort bằng Enter/Space.
- [ ] `prefers-reduced-motion` tắt animation.
- [ ] `tsc --noEmit` và ESLint không lỗi.

---

## 16. Cấu trúc file dự kiến

```
src/
├─ features/dashboard/
│  ├─ DashboardPage.tsx
│  ├─ components/
│  │  ├─ DashboardGreeting.tsx
│  │  ├─ StatsStrip.tsx
│  │  ├─ StatCard.tsx
│  │  ├─ TaskProgressCard.tsx
│  │  ├─ TaskStatusChart.tsx
│  │  ├─ ChartLegend.tsx
│  │  ├─ UpcomingCard.tsx
│  │  ├─ UpcomingItemRow.tsx
│  │  ├─ FileLibraryCard.tsx
│  │  ├─ FileTable.tsx
│  │  └─ FileRow.tsx
│  ├─ hooks/
│  │  ├─ useTaskStats.ts
│  │  ├─ useUpcomingItems.ts
│  │  └─ useDocuments.ts
│  ├─ lib/
│  │  ├─ stats.ts
│  │  └─ upcoming.ts
│  └─ types.ts
├─ components/
│  ├─ file/
│  │  ├─ FileViewerDialog.tsx
│  │  ├─ MarkdownEditor.tsx
│  │  ├─ OfficeViewer.tsx
│  │  └─ FileKindIcon.tsx
│  ├─ task/TaskFormDialog.tsx          # dùng chung với Calendar
│  └─ ui/{ProgressBar,ConfirmDialog,Skeleton,Toast}.tsx
├─ store/dashboardStore.ts
├─ lib/{db.ts,date.ts,task.ts,format.ts,validators.ts}
├─ types/{common,task,event,document}.ts
└─ styles/tokens.css
```

---

## 17. Phụ thuộc & câu hỏi cần duyệt

| # | Vấn đề | Đề xuất | Cần bạn quyết |
| --- | --- | --- | --- |
| 1 | Mức độ sửa file Office inline | v1: `.md` sửa đầy đủ, `.xlsx` sửa ô (P1), `.docx` chỉ xem, `.pptx` chỉ xem | Có đồng ý giới hạn này? |
| 2 | Thư viện xử lý file | `docx-preview`, `xlsx` (SheetJS), `pptxjs`, `mammoth`, `react-markdown` | Có muốn dùng WASM renderer khác (nặng hơn)? |
| 3 | Có cho upload file trực tiếp từ Dashboard? | P1 — thêm nút "Tải file lên", file không gắn task | Cần ở v1 không? |
| 4 | Widget "Sắp tới" có hiện nhóm "Quá hạn" ở đầu? | P1 | Cần ở v1 không? |
| 5 | Chart dùng SVG tự vẽ hay Recharts? | SVG tự vẽ (nhẹ, 1 biểu đồ) | Đồng ý? |
| 6 | Tên hiển thị người dùng | Lấy từ Settings, mặc định "bạn" | Đặt tên mặc định là gì? |
| 7 | Deep-link `/calendar?date=…` | Calendar đọc query param khi mount | Đồng ý? |
| 8 | Sắp xếp file mặc định | `updatedAt desc` | Đồng ý? |

---

## 18. Định nghĩa hoàn thành (DoD)

1. Spec này được duyệt (các câu hỏi §17 có câu trả lời).
2. Toàn bộ interface trong §4–§5 nằm đúng file `src/types/` và `src/features/dashboard/types.ts`.
3. Component trong §8 tồn tại đúng đường dẫn, có props khớp §9.
4. Acceptance criteria §15 pass.
5. Không có dữ liệu domain bị nhân đôi vào Zustand.
