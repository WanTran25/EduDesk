# ĐẶC TẢ CHI TIẾT — MODULE 02: CALENDAR & TASK MANAGEMENT

## 0. Thông tin tài liệu

| Trường | Giá trị |
| --- | --- |
| Tên module | Calendar & Task Management (Lịch & Công việc) |
| Mã module | `02` |
| Phiên bản | `0.1` — Draft, chờ duyệt |
| Tài liệu gốc | `specs/edu-desk-spec.md` — §3 Module 2 |
| Tech stack | React + Vite + TypeScript, Tailwind CSS, Zustand, Dexie.js |
| Phụ thuộc module | Module 01 (Dashboard) — dùng chung Task model, `FileViewerDialog`, `ProgressBar` |
| Là nguồn dữ liệu cho | Dashboard: stats + widget "Sắp tới" |

---

## 1. Mục tiêu & phạm vi

### 1.1 Mục tiêu
Calendar là **nguồn sự thật duy nhất** cho thời gian biểu, task và KPI. Người dùng cần:

1. Nhìn thấy toàn bộ tháng trong một lưới gọn, màu pastel dễ phân loại.
2. Mở một ngày và thao tác ngay: thêm/sửa/xoá task, cập nhật tiến độ, đính kèm file.
3. Chuyển sang Agenda để đọc danh sách công việc sắp tới như một cuốn sổ.

### 1.2 Trong phạm vi (v1.0)
- Month View dạng lưới 7 cột, tuần bắt đầu Thứ Hai.
- Agenda View nhóm theo ngày.
- Day Detail Panel (slide-over) khi click ngày.
- CRUD Task/KPI: tên, mô tả, deadline, trạng thái, tiến độ, ưu tiên, phân loại.
- CRUD Sự kiện lịch (họp, kiểm tra, nhắc việc).
- Progress Bar chỉnh được %.
- Kéo-thả file vào task, mở/sửa inline bằng viewer dùng chung.
- Bộ lọc theo trạng thái / loại / phân loại.

### 1.3 Ngoài phạm vi (v1.0)
- Không có Week View / Day View dạng lưới giờ (chỉ Month + Agenda).
- Không lặp lại sự kiện (recurring) — P2.
- Không kéo-thả task sang ngày khác để dời hạn (P1, xem §16).
- Không nhắc nhở qua notification hệ thống — P2.

---

## 2. Vị trí & điều hướng

- **Route**: `/calendar`
- **Query param**: `?date=YYYY-MM-DD` — khi có, tự `selectDate(date)` và mở Day Detail Panel; `cursor` đặt về tháng chứa ngày đó.
- **Điều hướng vào**: từ Dashboard (item "Sắp tới", stat card "Quá hạn").
- **Điều hướng ra**: mở `FileViewerDialog` (không đổi route); không có route con.
- **Trạng thái URL**: view (`month`/`agenda`) và `date` nên đồng bộ với URL để reload không mất ngữ cảnh (khuyến nghị, không bắt buộc v1).

---

## 3. Quy ước chung

| Quy ước | Giá trị |
| --- | --- |
| Tuần bắt đầu | **Thứ Hai** (`T2 T3 T4 T5 T6 T7 CN`) |
| Lưới tháng | Luôn 6 hàng × 7 cột để chiều cao ổn định, kể cả tháng 28 ngày |
| Ngày ngoài tháng | Vẫn hiển thị, mờ 40%, click được |
| Ngày hôm nay | Viền `--primary`, chữ đậm |
| Ngày đang chọn | Nền `--surface-2` + viền trong 2px `--primary` |
| Hiển thị giờ | `HH:mm` 24h; item `allDay` hiện "Cả ngày" |
| Lưu ngày | `ISODate` `"YYYY-MM-DD"` theo giờ địa phương |
| ID | `crypto.randomUUID()` |
| Tìm kiếm | Bỏ dấu tiếng Việt, không phân biệt hoa/thường |

### 3.1 Tiện ích ngày tháng (`src/lib/date.ts`)

```ts
export function toISODate(d: Date): ISODate;                 // local date, không dùng toISOString()
export function parseISODate(s: ISODate): Date;              // new Date(y, m-1, d) — tránh lệch timezone
export function startOfWeekMonday(d: Date): Date;
export function getMonthMatrix(year: number, month: number): Date[]; // 42 phần tử
export function addDays(d: Date, n: number): Date;
export function addMonths(d: Date, n: number): Date;
export function isSameDay(a: Date, b: Date): boolean;
export function isToday(d: Date): boolean;
export function formatDayLabel(d: Date): string;             // "Hôm nay" | "Ngày mai" | "Thứ Bảy, 13/12"
export function formatMonthTitle(d: Date): string;           // "Tháng 12, 2026"
export function formatTime(t: string | null): string;        // "14:30" | "Cả ngày"
```

> **Quan trọng**: không dùng `date.toISOString().slice(0,10)` để lấy ngày — sẽ lệch 1 ngày với múi giờ +07:00. Luôn dùng `toISODate`.

---

## 4. Mô hình dữ liệu

### 4.1 Tham chiếu canonical (định nghĩa đầy đủ tại `01-dashboard-spec.md` §4)

> Nguồn chuẩn code: `src/types/task.ts`, `src/types/event.ts`, `src/types/document.ts`.

```ts
export type TaskType = 'task' | 'kpi';
export type TaskStatus = 'todo' | 'in_progress' | 'done';   // "overdue" là suy ra, không lưu

export interface Task {
  id: ID;
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  progress: number;              // 0..100
  priority: 'low' | 'medium' | 'high';
  category: TaskCategory;        // lesson-plan | report | observation | meeting | admin | personal
  startDate: ISODate | null;
  dueDate: ISODate | null;       // ngày đến hạn (index để query lịch)
  dueTime: string | null;        // "14:30" | null
  completedAt: ISODateTime | null;
  attachmentIds: ID[];           // DocumentMeta.id
  tags: string[];
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export interface CalendarEvent {
  id: ID;
  title: string;
  description: string;
  date: ISODate;
  allDay: boolean;
  startTime: string | null;
  endTime: string | null;
  type: 'meeting' | 'exam' | 'deadline' | 'reminder' | 'other';
  taskId: ID | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}
```

### 4.2 Kiểu nhập liệu (form values)

```ts
// src/features/calendar/types.ts
export interface TaskFormValues {
  title: string;
  description: string;
  type: TaskType;
  status: TaskStatus;
  progress: number;
  priority: TaskPriority;
  category: TaskCategory;
  startDate: ISODate | null;
  dueDate: ISODate | null;       // lấy từ deadline date picker
  dueTime: string | null;        // lấy từ time picker, null nếu "cả ngày"
  attachmentIds: ID[];
  tags: string[];
}

export interface EventFormValues {
  title: string;
  description: string;
  date: ISODate;
  allDay: boolean;
  startTime: string | null;
  endTime: string | null;
  type: EventType;
  taskId: ID | null;
}
```

### 4.3 View model cho lưới & agenda

```ts
export type CalendarView = 'month' | 'agenda';

export type CalendarItem =
  | { kind: 'task'; task: Task }
  | { kind: 'event'; event: CalendarEvent };

export interface MonthCell {
  date: ISODate;
  dayOfMonth: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  isSelected: boolean;
  tasks: Task[];        // đã lọc theo filters, sắp theo giờ rồi ưu tiên
  events: CalendarEvent[];
  totalCount: number;   // tasks + events
}

export interface AgendaGroup {
  date: ISODate;
  label: string;        // "Hôm nay", "Ngày mai", "Thứ Bảy, 13/12"
  items: CalendarItem[];
}

export interface CalendarFilters {
  statuses: TaskStatus[];        // [] = tất cả
  types: TaskType[];             // [] = tất cả
  categories: TaskCategory[];    // [] = tất cả
  showEvents: boolean;           // mặc định true
}

export const DEFAULT_FILTERS: CalendarFilters = {
  statuses: [],
  types: [],
  categories: [],
  showEvents: true,
};
```

### 4.4 Quy tắc trạng thái & tiến độ (bắt buộc, dùng chung)

| Hành động người dùng | Kết quả |
| --- | --- |
| Kéo progress lên `100` | `status = 'done'`, `completedAt = now` |
| Chọn status `done` | `progress = 100`, `completedAt = now` |
| Đổi status từ `done` → `in_progress` | `progress = min(progress, 90)`, `completedAt = null` |
| Đổi status `→ todo` | `progress = 0`, `completedAt = null` |
| Đổi status `todo → in_progress` | giữ `progress`, nếu `0` thì đặt `10` |
| Task có `dueDate` quá khứ và chưa `done` | **Suy ra** `overdue` (không đổi status) |
| Sửa `dueDate`/`dueTime` | `overdue` tự tính lại; không đụng status |

```ts
// src/lib/task.ts
export function applyStatusProgress(
  task: Pick<Task, 'status' | 'progress' | 'completedAt'>,
  patch: Partial<Pick<Task, 'status' | 'progress'>>,
): Partial<Task>;
```

---

## 5. Lưu trữ & truy vấn

### 5.1 Dexie schema

Dùng chung DB với Dashboard (xem `01-dashboard-spec.md` §6). Các index phục vụ Calendar:

```ts
db.version(1).stores({
  tasks: 'id, status, type, category, dueDate, startDate, updatedAt, *attachmentIds, *tags',
  events: 'id, date, type, taskId, updatedAt',
  documents: 'id, name, kind, updatedAt, createdAt, lastOpenedAt, *taskIds, *tags',
  documentBlobs: 'id',
});
```

### 5.2 Repository / API

```ts
// src/features/calendar/api.ts
export interface CalendarQueries {
  // đọc
  getRange(from: ISODate, to: ISODate): Promise<{ tasks: Task[]; events: CalendarEvent[] }>;
  getTasksByDate(date: ISODate): Promise<Task[]>;      // startDate <= date <= dueDate? xem 5.3
  getDocumentsMeta(ids: ID[]): Promise<DocumentMeta[]>;

  // task
  createTask(values: TaskFormValues): Promise<Task>;
  updateTask(id: ID, values: Partial<TaskFormValues>): Promise<Task>;
  deleteTask(id: ID): Promise<void>;                    // giữ file, chỉ gỡ taskIds
  setTaskStatus(id: ID, status: TaskStatus): Promise<void>;
  setTaskProgress(id: ID, progress: number): Promise<void>;

  // event
  createEvent(values: EventFormValues): Promise<CalendarEvent>;
  updateEvent(id: ID, values: Partial<EventFormValues>): Promise<CalendarEvent>;
  deleteEvent(id: ID): Promise<void>;

  // attachment
  attachFile(taskId: ID, file: File): Promise<{ document: DocumentMeta; deduped: boolean }>;
  unlinkAttachment(taskId: ID, documentId: ID): Promise<void>;   // chỉ gỡ liên kết
}
```

### 5.3 Quy tắc task xuất hiện trên ngày

- Task **có `dueDate`**: xuất hiện ở ngày `dueDate`.
- Task **có `startDate`** và `startDate !== dueDate`: xuất hiện thêm ở ngày `startDate` với dấu hiệu "bắt đầu" (chip nhạt hơn). Nếu chỉ muốn 1 điểm, dùng `dueDate`. **Đề xuất v1**: hiển thị ở `dueDate`; nếu không có `dueDate` thì dùng `startDate`; nếu cả hai trống, task nằm trong mục "Chưa lên lịch" (P1).
- Task không có ngày nào → không nằm trong lưới; hiển thị ở banner "N việc chưa lên lịch" phía trên lưới (click mở danh sách).
- Event xuất hiện ở `event.date`.

Truy vấn tháng: lấy rộng hơn lưới 1 tuần mỗi phía để chip ngày ngoài tháng vẫn đúng.

```ts
const { start, end } = getVisibleRange(cursor); // Thứ Hai đầu lưới → CN cuối lưới
const { tasks, events } = await api.getRange(toISODate(start), toISODate(end));
```

### 5.4 Ghi dữ liệu & transaction

- `attachFile` chạy trong 1 transaction Dexie: validate → tạo `DocumentMeta` + `DocumentBlob` → cập nhật `Task.attachmentIds`, `DocumentMeta.taskIds`.
- Nếu task đã có file cùng `fileName` + `size` → trả `deduped: true`, không tạo bản ghi mới, chỉ đảm bảo đã liên kết.
- `deleteTask`: xoá task, gỡ `taskId` khỏi `documents.taskIds`; **không xoá file** (file có thể dùng ở task khác / AI Hub).

---

## 6. State management

### 6.1 Zustand — chỉ UI state

```ts
// src/store/calendarStore.ts
interface CalendarUIStore {
  view: CalendarView;              // 'month' | 'agenda'
  cursor: ISODate;                 // ngày đại diện tháng đang xem
  selectedDate: ISODate | null;    // null = panel đóng
  filters: CalendarFilters;

  setView(view: CalendarView): void;
  setCursor(date: ISODate): void;
  goToday(): void;
  prevMonth(): void;
  nextMonth(): void;
  selectDate(date: ISODate): void;
  closePanel(): void;
  setFilters(patch: Partial<CalendarFilters>): void;
  resetFilters(): void;
}
```

- `persist` vào `localStorage` key `edudesk.calendar.ui`, chỉ lưu `view` và `filters`.
- `selectedDate` **không** persist.
- Khi route có `?date=`, `useEffect` gọi `setCursor` + `selectDate`.

### 6.2 Hooks dữ liệu (Dexie liveQuery)

```ts
// src/features/calendar/hooks/
useMonthData(cursor: ISODate, filters: CalendarFilters):
  { cells: MonthCell[]; unplannedCount: number; isLoading: boolean };

useAgendaData(from: ISODate, filters: CalendarFilters):
  { groups: AgendaGroup[]; isLoading: boolean };

useDayData(date: ISODate, filters: CalendarFilters):
  { tasks: Task[]; events: CalendarEvent[]; isLoading: boolean };

useTaskMutations(): {
  createTask; updateTask; deleteTask; setStatus; setProgress;
  attachFile; unlinkAttachment; isMutating: boolean;
  error: string | null;
};
```

- Mọi mutation cập nhật Dexie → `liveQuery` tự đẩy sang Dashboard (stats, upcoming) mà không cần event bus.
- Sau mutation, panel ngày giữ nguyên; form đóng; toast xác nhận.
- Optimistic UI: cập nhật state cục bộ ngay (checkbox/progress), rollback + toast lỗi nếu Dexie fail.

### 6.3 Tương tác giữa các store
- Không copy task vào Zustand.
- Dashboard đọc trực tiếp DB; Calendar là nơi duy nhất ghi Task/Event.
- Settings store giữ `displayName`, `theme`, `weekStartsOn` (mặc định Monday).

---

## 7. Cây component

```
CalendarPage
├─ CalendarToolbar
│  ├─ MonthNavigator            (‹ Tháng 12, 2026 › , nút "Hôm nay")
│  ├─ ViewToggle                (Lịch tháng / Danh sách)
│  ├─ CalendarFiltersBar        (popover: trạng thái, loại, phân loại, sự kiện)
│  └─ UnplannedTasksBanner      (P1)
├─ MonthView
│  ├─ MonthWeekdayHeader        (T2…CN)
│  ├─ MonthDayCell × 42
│  │  ├─ DayNumber
│  │  ├─ CalendarItemChip × ≤3
│  │  └─ DayOverflowPopover     ("+N")
│  └─ MonthGridSkeleton
├─ AgendaView
│  ├─ AgendaDayGroup × N
│  │  ├─ AgendaDayLabel         (sticky)
│  │  ├─ AgendaTaskRow
│  │  └─ AgendaEventRow
│  └─ AgendaEmptyState
├─ DayDetailPanel (slide-over)
│  ├─ DaySummaryHeader
│  ├─ EventSection
│  │  └─ EventRow × N
│  ├─ TaskSection
│  │  ├─ TaskCard × N
│  │  └─ DayEmptyState
│  ├─ DayPanelFooter            ("+ Thêm việc", "+ Thêm sự kiện")
│  └─ PanelSkeleton
├─ TaskFormDialog
│  ├─ TaskFields (cột trái)
│  ├─ DeadlinePicker
│  ├─ StatusProgressControl
│  └─ AttachmentDropzone + AttachmentList
├─ EventFormDialog
├─ DeleteConfirmDialog
├─ FileViewerDialog             (shared từ Module 01)
└─ Toast
```

### Bảng component & trách nhiệm

| # | Component | File dự kiến | Trách nhiệm |
| --- | --- | --- | --- |
| 1 | `CalendarPage` | `features/calendar/CalendarPage.tsx` | Ghép view, đọc query param, xử lý loading |
| 2 | `CalendarToolbar` | `.../components/CalendarToolbar.tsx` | Điều hướng tháng, đổi view, filter |
| 3 | `MonthView` | `.../components/MonthView.tsx` | Lưới 42 ô, keyboard nav |
| 4 | `MonthDayCell` | `.../components/MonthDayCell.tsx` | 1 ngày: số, chip, overflow |
| 5 | `CalendarItemChip` | `.../components/CalendarItemChip.tsx` | Chip task/event, màu pastel |
| 6 | `DayOverflowPopover` | `.../components/DayOverflowPopover.tsx` | Danh sách item bị ẩn |
| 7 | `AgendaView` | `.../components/AgendaView.tsx` | Danh sách nhóm theo ngày |
| 8 | `AgendaDayGroup` | `.../components/AgendaDayGroup.tsx` | 1 nhóm ngày + items |
| 9 | `AgendaTaskRow` | `.../components/AgendaTaskRow.tsx` | Dòng task có checkbox + progress |
| 10 | `AgendaEventRow` | `.../components/AgendaEventRow.tsx` | Dòng sự kiện |
| 11 | `DayDetailPanel` | `.../components/DayDetailPanel.tsx` | Slide-over chi tiết ngày |
| 12 | `TaskCard` | `.../components/TaskCard.tsx` | Card task đầy đủ trong panel |
| 13 | `EventRow` | `.../components/EventRow.tsx` | Dòng sự kiện trong panel |
| 14 | `TaskFormDialog` | `.../components/TaskFormDialog.tsx` | Form thêm/sửa task (dùng cả Dashboard) |
| 15 | `EventFormDialog` | `.../components/EventFormDialog.tsx` | Form thêm/sửa sự kiện |
| 16 | `AttachmentDropzone` | `.../components/AttachmentDropzone.tsx` | Kéo-thả/chọn file |
| 17 | `AttachmentList` | `.../components/AttachmentList.tsx` | Chip file đính kèm |
| 18 | `StatusProgressControl` | `.../components/StatusProgressControl.tsx` | Select trạng thái + slider % |
| 19 | `CalendarFiltersBar` | `.../components/CalendarFiltersBar.tsx` | Popover filter đa chọn |
| 20 | `DeleteConfirmDialog` | `components/ui/ConfirmDialog.tsx` | Xác nhận xoá (shared) |
| 21 | `ProgressBar` | `components/ui/ProgressBar.tsx` | Thanh tiến độ (shared) |
| 22 | `FileViewerDialog` | `components/file/FileViewerDialog.tsx` | Xem/sửa file (shared) |

---

## 8. Đặc tả chi tiết component

### 8.1 `CalendarPage`

- Đọc `useSearchParams()`; nếu có `date` hợp lệ → `selectDate`.
- Bố cục: toolbar dính trên cùng (`sticky top-0`, nền `--paper` + blur nhẹ), nội dung cuộn.
- Khi panel mở trên desktop: nội dung lưới co lại (không che), panel rộng 420px ở cột phải. Trên mobile: panel là bottom sheet full-screen.
- Loading: skeleton lưới/agenda; giữ toolbar tương tác được.

### 8.2 `CalendarToolbar`

```ts
interface CalendarToolbarProps {
  cursor: ISODate;
  view: CalendarView;
  filters: CalendarFilters;
  onPrevMonth(): void;
  onNextMonth(): void;
  onToday(): void;
  onViewChange(view: CalendarView): void;
  onFiltersChange(patch: Partial<CalendarFilters>): void;
  onResetFilters(): void;
}
```

- Trái: `‹` / `Tháng 12, 2026` / `›`, nút chữ "Hôm nay".
- Phải: segmented control `Lịch tháng | Danh sách` (dạng pill, KHÔNG dùng tab gạch chân), nút "Bộ lọc" kèm badge số filter đang bật.
- Filter popover: checkbox theo nhóm; có "Xoá bộ lọc"; đóng khi click ngoài/Esc.
- Mobile: ẩn chữ "Hôm nay" thành icon; filter mở dạng sheet.

### 8.3 `MonthView` + `MonthDayCell`

```ts
interface MonthViewProps {
  cells: MonthCell[];
  selectedDate: ISODate | null;
  onSelectDate(date: ISODate): void;
  onOpenItem(item: CalendarItem): void;
  onShowMore(date: ISODate): void;
}

interface MonthDayCellProps {
  cell: MonthCell;
  maxChips?: number;             // mặc định 3
  onSelect(date: ISODate): void;
  onOpenItem(item: CalendarItem): void;
  onShowMore(date: ISODate): void;
}
```

**Cấu trúc ô ngày:**
1. Số ngày, góc phải trên (hoặc trái trên). Hôm nay: số nằm trong vòng tròn `--primary`.
2. Tối đa 3 chip. Chip = nền pastel nhạt, chấm màu đậm bên trái, text 12px truncate.
   - Task chip: `[●] Tên việc` (chấm theo category). Quá hạn → chấm `--peach-ink` + icon cảnh báo nhỏ.
   - Event chip: `08:00 Tên sự kiện`, nền theo `EventType` (meeting → peach, exam → butter, deadline → rose, reminder → sky, other → lilac).
   - Task `done`: chấm mint + gạch ngang nhẹ trên tên.
3. Nếu còn item: dòng "+3 việc khác" → mở popover.
4. Ô ngoài tháng: opacity 40%; vẫn click được (sẽ đổi cursor tháng nếu cần).
5. Ô hôm nay: viền 1.5px `--primary`; ô đang chọn: viền trong 2px + nền `--surface-2`.
6. Hover: nền `--surface-2`, không transform.

- Chiều cao hàng tối thiểu 112px desktop, 88px tablet, 72px mobile.
- Mobile: chỉ hiện 2 chip dạng chấm tròn + số; tap mở panel ngày (không cố hiển thị tên).
- `React.memo` theo `cell.date + totalCount + selectedDate`.

**Keyboard nav (role="grid"):**
- Mũi tên di chuyển giữa ô (tự chuyển tháng khi vượt biên), `Enter/Space` chọn ngày, `Esc` đóng panel.
- Chỉ 1 ô có `tabIndex=0` tại một thời điểm (roving tabindex).

### 8.4 `DayOverflowPopover`

- Mở dưới ô ngày (hoặc trên nếu sát đáy), rộng 280px, liệt kê toàn bộ item của ngày.
- Mỗi dòng: giờ + chấm màu + tên + trạng thái/progress.
- Footer: "Mở ngày 13/12" → mở panel.
- `Esc`/click ngoài đóng; focus trap.

### 8.5 `AgendaView` + `AgendaDayGroup`

```ts
interface AgendaViewProps {
  groups: AgendaGroup[];
  isLoading: boolean;
  onOpenItem(item: CalendarItem): void;
  onToggleDone(taskId: ID): void;
  onSelectDate(date: ISODate): void;
  onCreateTask(date: ISODate): void;
}
```

- Phạm vi mặc định: từ hôm nay đến hết tháng hiện tại + 30 ngày (hoặc từ đầu tháng đang xem nếu cursor ở quá khứ). Ghi rõ trên tiêu đề: "Từ 12/12".
- Mỗi nhóm: nhãn ngày sticky (`top` dưới toolbar) + đường kẻ mảnh.
- Task row: checkbox tròn bên trái, title, chip category, giờ hạn, `ProgressBar` nhỏ, số file đính kèm. Click row (ngoài checkbox) → mở `TaskFormDialog`.
- Event row: icon loại + giờ + title; click → `EventFormDialog`.
- Ngày trống giữa các nhóm **không** hiển thị (chỉ ngày có item), trừ hôm nay (luôn hiện để có CTA).
- Empty: "Không có việc nào trong khoảng này." + "Thêm việc".
- Mobile: row cao 72px, thông tin phụ xuống dòng.

### 8.6 `DayDetailPanel`

```ts
interface DayDetailPanelProps {
  date: ISODate | null;
  tasks: Task[];
  events: CalendarEvent[];
  isLoading: boolean;
  onClose(): void;
  onCreateTask(date: ISODate): void;
  onCreateEvent(date: ISODate): void;
  onEditTask(task: Task): void;
  onDeleteTask(task: Task): void;
  onToggleTask(task: Task): void;
  onProgressChange(taskId: ID, progress: number): void;
  onEditEvent(event: CalendarEvent): void;
  onDeleteEvent(event: CalendarEvent): void;
  onOpenAttachment(documentId: ID): void;
  onUnlinkAttachment(taskId: ID, documentId: ID): void;
  onPrevDay(): void;
  onNextDay(): void;
}
```

- Header: `‹` + "Thứ Sáu, 12/12/2026" + `›`, tóm tắt "3 việc · 2 sự kiện", nút đóng `×`.
- Nội dung cuộn; section "Sự kiện" (nếu có) rồi "Công việc & KPI".
- Sắp xếp task: chưa xong trước (theo giờ hạn, rồi ưu tiên high→low), task done xuống cuối.
- Footer dính đáy: 2 nút "Thêm việc" (primary), "Thêm sự kiện" (secondary).
- Trạng thái rỗng: "Ngày này đang trống." + 2 CTA.
- Đóng: nút ×, `Esc`, click overlay. Trên desktop không có overlay che lưới (chỉ panel trượt vào); mobile có overlay mờ.
- Focus trap khi mở; trả focus về ô ngày đã chọn.

### 8.7 `TaskCard`

```ts
interface TaskCardProps {
  task: Task;
  onToggleDone(task: Task): void;
  onEdit(task: Task): void;
  onDelete(task: Task): void;
  onProgressChange(taskId: ID, progress: number): void;
  onOpenAttachment(documentId: ID): void;
  onUnlinkAttachment(taskId: ID, documentId: ID): void;
}
```

Bố cục:
```
┌─────────────────────────────────────────────────────────┐
│ ○  Giáo án Toán 4                              ⋯        │
│    [Giáo án]  [Cao]  ·  Hạn 14:30                       │
│    ▓▓▓▓▓▓░░░░░░░░  60%                                  │
│    📎 giao-an.docx  📎 ke-hoach.md                      │
└─────────────────────────────────────────────────────────┘
```

- Checkbox tròn: `todo` rỗng, `in_progress` nửa, `done` tích mint + gạch ngang title.
- Click title → mở form sửa. Menu `⋯`: "Sửa", "Nhân bản" (P1), "Xoá".
- Progress: click vào thanh để nhảy %; kéo slider (step 5) hiện trong popover nhỏ; hiển thị số % bên phải. Khi = 100 tự chuyển done (theo §4.4).
- Attachment: chip nhỏ `📎 tên file`; click mở viewer; `×` trên chip → gỡ liên kết (confirm nhẹ: "Gỡ file khỏi việc này? File vẫn còn trong thư viện.").
- Task `overdue`: viền trái 3px `--peach-ink`, nhãn "Quá hạn" nhỏ.
- Task done: giảm opacity 70%.

### 8.8 `TaskFormDialog`

```ts
interface TaskFormDialogProps {
  open: boolean;
  task?: Task | null;              // có = sửa
  defaultDate?: ISODate | null;    // ngày đang chọn
  onOpenChange(open: boolean): void;
  onSubmit(values: TaskFormValues): Promise<void>;
  onDelete?(task: Task): void;
}
```

- Dùng `react-hook-form` + `zodResolver(taskFormSchema)`.
- Desktop: dialog `max-w-2xl`, 2 cột; Mobile: full-screen sheet.
- Trường:
  1. **Tên** (bắt buộc, autofocus, max 120) — hàng đầy đủ.
  2. **Mô tả** textarea 4 dòng (max 2.000).
  3. **Loại**: segmented `Công việc | KPI`.
  4. **Phân loại**: select có chấm màu pastel.
  5. **Ưu tiên**: segmented `Thấp | Trung bình | Cao`.
  6. **Trạng thái**: select 3 mức.
  7. **Tiến độ**: slider + input số (0–100), đồng bộ theo §4.4.
  8. **Bắt đầu**: date picker (tuỳ chọn).
  9. **Hạn chót**: date picker + time picker + toggle "Cả ngày" (mặc định bật, `dueTime = null`).
  10. **Tệp đính kèm**: `AttachmentDropzone` + `AttachmentList`.
- Footer: "Huỷ" / "Lưu thay đổi" (sửa) hoặc "Thêm việc" (tạo). Nút submit disabled khi đang lưu.
- Nếu đóng khi form dirty → confirm "Bỏ thay đổi?".
- Lỗi server/Dexie → toast đỏ + giữ form mở.
- Optional `onDelete` hiện nút "Xoá việc" ở góc trái footer khi sửa.

### 8.9 `EventFormDialog`

```ts
interface EventFormDialogProps {
  open: boolean;
  event?: CalendarEvent | null;
  defaultDate?: ISODate | null;
  onOpenChange(open: boolean): void;
  onSubmit(values: EventFormValues): Promise<void>;
  onDelete?(event: CalendarEvent): void;
}
```

- Trường: Tên (bắt buộc), Ngày, "Cả ngày" toggle, Giờ bắt đầu/kết thúc, Loại sự kiện (icon + nhãn), Mô tả, liên kết task (P1 — select task cùng ngày).
- Validate `endTime > startTime` nếu cùng ngày và không all-day.
- Dialog nhỏ hơn task (`max-w-lg`).

### 8.10 `AttachmentDropzone` + `AttachmentList`

```ts
interface AttachmentDropzoneProps {
  taskId?: ID;                       // undefined khi tạo mới → giữ File tạm trong form
  attachments: DocumentMeta[];
  maxFiles?: number;                 // 10
  maxSizeMb?: number;                // 50
  onAttach(taskId: ID, file: File): Promise<void>;
  onRemove(documentId: ID): void;    // gỡ liên kết
  onOpen(documentId: ID): void;
  disabled?: boolean;
}
```

- Vùng kéo-thả dashed 1.5px `--line`, cao 96px; hover/drag-over đổi viền `--primary` + nền pastel nhạt.
- Text: "Kéo file vào đây hoặc **chọn từ máy**" + "DOCX, XLSX, PPTX, MD · tối đa 50 MB".
- Chấp nhận đúng 4 loại; sai loại → toast "Chỉ nhận file Word, Excel, PowerPoint hoặc Markdown."
- Quá dung lượng → toast kèm tên file.
- Trong lúc upload: progress từng file (đọc Blob trong bộ nhớ, nhanh; hiển thị thanh không xác định nếu cần).
- **Khi tạo task mới**: giữ `File[]` trong form state, submit task trước → `attachFile` lần lượt; nếu 1 file lỗi, task vẫn được tạo và toast báo file lỗi.
- `AttachmentList`: chip `icon + name + size` + nút `×` (gỡ liên kết) + click mở viewer. File không tồn tại → chip lỗi "Không tìm thấy file".

### 8.11 `StatusProgressControl`

```ts
interface StatusProgressControlProps {
  status: TaskStatus;
  progress: number;
  onChange(patch: { status?: TaskStatus; progress?: number }): void;
  disabled?: boolean;
}
```

- Select trạng thái + slider + input số.
- Áp dụng quy tắc §4.4 ngay khi thay đổi, hiển thị nhất quán (không để trạng thái "done" mà 40%).
- Thanh tiến độ đổi màu: `todo` sky, `in_progress` lilac, `done` mint, `overdue` peach.

### 8.12 `CalendarFiltersBar`

- Popover gồm 4 nhóm:
  - Trạng thái: Chưa làm / Đang làm / Hoàn thành.
  - Loại: Công việc / KPI.
  - Phân loại: 6 category với chấm màu.
  - Hiện sự kiện: toggle.
- Nút "Xoá bộ lọc" khi có ít nhất 1 filter khác mặc định.
- Kết quả áp dụng tức thì cho cả Month và Agenda; filter không ảnh hưởng Dashboard.
- Filter ẩn task quá hạn? Không — trạng thái lọc theo `status` gốc; task quá hạn vẫn thuộc `todo/in_progress`. Thêm chip nhanh "Chỉ quá hạn" (P1).

---

## 9. Wireframe & layout

### 9.1 Desktop — Month View

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ ‹  Tháng 12, 2026  ›   [Hôm nay]        [Lịch tháng | Danh sách]  [Bộ lọc 2]│
├─────────────────────────────────────────────────────────────────────────────┤
│  T2        T3        T4        T5        T6        T7        CN             │
├───────────┬───────────┬───────────┬───────────┬───────────┬───────────┬──────┤
│ 1         │ 2         │ 3         │ 4         │ 5         │ 6         │ 7    │
│ ● Việc A  │ ● Họp tổ  │           │ ● Báo cáo │           │ ● Dự giờ  │      │
│ ● Việc B  │ 08:00     │           │           │           │           │      │
│ +2 việc   │           │           │           │           │           │      │
├───────────┼───────────┼───────────┼───────────┼───────────┼───────────┼──────┤
│ 8         │ 9         │ 10        │ 11        │ 12 (Hôm  │ 13        │ 14   │
│           │ ● Giáo án │           │ ● Kiểm tra│  nay)     │ ● Việc E  │      │
│           │           │           │           │ ● Việc C  │           │      │
│           │           │           │           │ ● Việc D  │           │      │
│           │           │           │           │ +1 việc   │           │      │
└───────────┴───────────┴───────────┴───────────┴───────────┴───────────┴──────┘
                                          ┌──────────────────────────────────┐
                                          │ ‹  Thứ Sáu, 12/12/2026  ›     × │
                                          │ 2 việc · 1 sự kiện               │
                                          │ ── Sự kiện ──────────────────── │
                                          │ 08:00  Họp tổ chuyên môn         │
                                          │ ── Công việc & KPI ──────────── │
                                          │ ○ Giáo án Toán 4                │
                                          │   [Giáo án][Cao] Hạn 14:30      │
                                          │   ▓▓▓▓▓▓░░░░ 60%                │
                                          │ ○ Nộp báo cáo tuần              │
                                          │   + Thêm việc  + Thêm sự kiện   │
                                          └──────────────────────────────────┘
```

### 9.2 Desktop — Agenda View

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ ‹  Tháng 12, 2026  ›   [Hôm nay]        [Lịch tháng | Danh sách]  [Bộ lọc]  │
├─────────────────────────────────────────────────────────────────────────────┤
│ Hôm nay · Thứ Sáu, 12/12                                                    │
│  ○  Giáo án Toán 4            [Giáo án]  14:30   ▓▓▓▓▓░░ 60%   📎 1         │
│  ○  Nộp báo cáo tuần          [Báo cáo]  Cả ngày ▓▓░░░░░ 30%                │
│  ◆  08:00 Họp tổ chuyên môn                                                 │
│                                                                             │
│ Ngày mai · Thứ Bảy, 13/12                                                   │
│  ○  Soạn đề kiểm tra          [Giáo án]  09:00   ░░░░░░░ 0%                 │
│                                                                             │
│ Thứ Hai, 15/12                                                              │
│  ○  Dự giờ tiết 3             [Dự giờ]   08:00   ▓▓▓▓▓▓▓ 100% ✓            │
└─────────────────────────────────────────────────────────────────────────────┘
```

### 9.3 Mobile
- Toolbar 2 hàng: hàng 1 điều hướng tháng; hàng 2 toggle view + filter.
- Lưới tháng: mỗi ô vuông ~48px, chỉ số ngày + tối đa 2 chấm màu + "+N"; tap mở panel.
- Panel ngày: bottom sheet toàn màn hình, header dính, footer 2 nút.
- Form task: full-screen sheet, các trường 1 cột, footer sticky.

### 9.4 Nguyên tắc bố cục
- Lưới canh đều, đường kẻ `1px var(--line)`; không dùng card bo tròn cho từng ô.
- Panel ngày là vùng `--surface` nổi trên `--paper`, có đường kẻ trái 1px thay vì shadow (trừ mobile).
- Toolbar dính, nền bán trong suốt + blur 8px.

---

## 10. Design direction

> Token màu, font, type scale, chuyển động: xem `01-dashboard-spec.md` §11. Module này **không định nghĩa token mới**, chỉ bổ sung cách dùng.

### 10.1 Cách dùng màu trong lịch
- Nền lưới: `--surface`, đường kẻ `--line`.
- Chip task: nền pastel theo category (bảng §11.2 của spec 01), chữ `--ink`, chấm màu `*-ink`.
- Chip quá hạn: nền `--peach`, chấm `--peach-ink`, icon cảnh báo 12px.
- Chip done: nền `--mint` nhạt hơn 40%, chữ `--ink-soft`, gạch ngang.
- Event: `meeting → peach`, `exam → butter`, `deadline → rose`, `reminder → sky`, `other → lilac`; chip có icon 12px thay chấm.
- Hôm nay: vòng tròn số ngày nền `--primary`, chữ `--on-primary`.
- Không dùng đỏ tươi cho quá hạn — peach đủ để chú ý mà không gây căng thẳng.

### 10.2 Nhịp điệu
- Month cell là nơi dày thông tin nhất → chip 12px, khoảng cách 4px, không icon thừa.
- Agenda và Day Panel là nơi đọc → title 14–15px, meta 12px, khoảng thở 12–16px.
- Điểm nhấn: lưới tháng có **một** ô hôm nay được tô; mọi thứ khác phẳng.

### 10.3 Copy
- Nút: "Thêm việc", "Lưu thay đổi", "Xoá việc", "Gỡ file", "Mở ngày 13/12".
- Không dùng "Submit", "OK", "Hủy bỏ thay đổi" (dùng "Bỏ thay đổi").
- Empty: "Ngày này đang trống." — không dùng "No data".

---

## 11. Tương tác, trạng thái & edge cases

| Tình huống | Hành vi |
| --- | --- |
| Task quá hạn | Viền trái + nhãn "Quá hạn"; vẫn đếm trong filter `todo/in_progress` |
| Task done rồi sửa deadline về quá khứ | Vẫn done, không overdue |
| Xoá task có file | Gỡ `taskId` khỏi document, file còn trong thư viện; không xoá blob |
| Gỡ file khỏi task | Chỉ bỏ `documentId` khỏi `attachmentIds` và `taskId` khỏi `document.taskIds` |
| Xoá file ở viewer | Không cho xoá file từ trong panel ngày (chỉ gỡ liên kết); xoá file thực hiện ở Dashboard |
| Kéo file sai loại | Toast lỗi, không thêm |
| Kéo nhiều file cùng lúc | Xử lý tuần tự, giữ thứ tự; tối đa 10 |
| Task không có dueDate | Không lên lưới; nằm trong "Chưa lên lịch" (P1) hoặc chỉ thấy khi mở form |
| Chuyển tháng khi panel mở | Panel đóng (selectedDate = null) để tránh lệch ngữ cảnh |
| Đổi filter khi đang mở panel | Panel cập nhật danh sách; nếu ngày trống hiện empty state |
| Date không hợp lệ trên URL | Bỏ qua query param, mở tháng hiện tại, toast nhẹ |
| Mutation thất bại | Rollback optimistic, toast "Không lưu được. Thử lại."; form mở |
| 2 tab cùng mở | Dexie liveQuery đồng bộ; form đang mở có thể ghi đè — v1 chấp nhận, P2 thêm version check |
| Năm < 1970 / > 2100 | Date picker giới hạn 1970–2100 |
| Sự kiện qua nửa đêm | v1 không hỗ trợ; validate `endTime > startTime`, ghi chú "Sự kiện qua đêm chưa hỗ trợ" |

---

## 12. Validation

```ts
// src/lib/validators.ts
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
  attachmentIds: z.array(z.string()).max(10, 'Tối đa 10 tệp').default([]),
  tags: z.array(z.string().max(24)).max(10).default([]),
}).refine(
  (v) => !v.startDate || !v.dueDate || v.startDate <= v.dueDate,
  { message: 'Hạn chót phải sau ngày bắt đầu', path: ['dueDate'] },
);

export const eventFormSchema = z.object({
  title: z.string().trim().min(1, 'Nhập tên sự kiện').max(120),
  description: z.string().max(1000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  allDay: z.boolean(),
  startTime: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  endTime: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  type: z.enum(['meeting', 'exam', 'deadline', 'reminder', 'other']),
  taskId: z.string().nullable(),
}).refine(
  (v) => v.allDay || (!!v.startTime && !!v.endTime && v.endTime > v.startTime),
  { message: 'Giờ kết thúc phải sau giờ bắt đầu', path: ['endTime'] },
);
```

**Quy tắc file:**
- Định dạng hợp lệ: `.docx`, `.xlsx`, `.pptx`, `.md` (kiểm tra cả extension và MIME; ưu tiên extension).
- Kích thước: 1 file ≤ 50 MB; tổng ≤ 200 MB/task (khuyến nghị).
- Số lượng: ≤ 10 file/task.
- Tên file: giữ nguyên; cắt hiển thị ở 40 ký tự.

---

## 13. Hiệu năng & accessibility

### Hiệu năng
- Query theo đúng khoảng lưới (visible range), không `toArray()` toàn bộ task mỗi lần render.
- Memo hoá `MonthCell`; build cells bằng `useMemo` từ dữ liệu range.
- Chỉ render 42 ô; agenda không virtualize ở v1 (< 200 item), nếu vượt → dùng `@tanstack/react-virtual` (P1).
- Debounce filter/search 150ms; progress slider cập nhật local, ghi DB khi thả tay (`onPointerUp`) + debounce 400ms.
- Dialog code-split; viewer chỉ import thư viện file khi mở (`await import('xlsx')`).
- Mục tiêu: chuyển tháng < 100ms với 1.000 task; mở panel < 100ms.

### Accessibility
- Lưới: `role="grid"`, mỗi ô `role="gridcell"`, `aria-selected`, `aria-label` đầy đủ ("Thứ Sáu 12/12/2026, 2 việc, 1 sự kiện").
- Roving tabindex + phím mũi tên/Enter/Esc như §8.3.
- Panel: `role="dialog"`, `aria-labelledby` header, focus trap, Esc đóng.
- Form: label liên kết qua `htmlFor`; lỗi `aria-invalid` + `aria-describedby`; thông báo lỗi dạng text, không chỉ viền đỏ.
- Checkbox trạng thái có `aria-label` ("Đánh dấu hoàn thành: Giáo án Toán 4").
- ProgressBar `role="progressbar"` + `aria-valuenow/min/max` + `aria-label`.
- Slider tiến độ dùng `<input type="range">` thật (hỗ trợ bàn phím).
- Dropzone: có `<input type="file">` ẩn nhưng focusable qua nút "chọn từ máy"; hỗ trợ chọn bằng bàn phím.
- Màu không phải tín hiệu duy nhất: trạng thái kèm icon/chữ.
- Tôn trọng `prefers-reduced-motion` cho panel trượt và chip.

---

## 14. Acceptance criteria

- [ ] `/calendar` render trong `AppShell`; `?date=` hợp lệ mở đúng tháng + panel ngày.
- [ ] Lưới đúng 6×7, tuần bắt đầu Thứ Hai, ô ngoài tháng mờ, hôm nay được đánh dấu.
- [ ] Mỗi ô hiện tối đa 3 chip + "+N"; popover liệt kê đủ item; click chip mở form tương ứng.
- [ ] Agenda nhóm theo ngày, sắp xếp tăng dần, có empty state và CTA.
- [ ] CRUD task đầy đủ trường; validation hiển thị đúng; dữ liệu lưu vào Dexie.
- [ ] Quy tắc đồng bộ status/progress §4.4 hoạt động ở form, TaskCard và Agenda.
- [ ] Task quá hạn hiển thị đúng, không làm task done thành overdue.
- [ ] Thêm/sửa/xoá sự kiện; validate giờ kết thúc.
- [ ] Kéo-thả file đúng loại lưu vào IndexedDB, liên kết task, mở được bằng viewer.
- [ ] Gỡ file khỏi task không xoá file khỏi thư viện.
- [ ] Xoá task không xoá file; Dashboard cập nhật ngay (liveQuery) không cần reload.
- [ ] Filter áp dụng cho cả Month và Agenda; badge số filter đúng.
- [ ] Keyboard nav lưới + focus trap panel hoạt động; Esc đóng panel/dialog.
- [ ] Mobile: lưới gọn, panel bottom sheet, form 1 cột dùng được.
- [ ] Dark/light mode đúng token; pastel đủ tương phản.
- [ ] `prefers-reduced-motion` tắt animation panel/chip.
- [ ] Với 1.000 task, chuyển tháng < 100ms trên máy tham chiếu.
- [ ] `tsc --noEmit` và ESLint không lỗi.

---

## 15. Cấu trúc file dự kiến

```
src/
├─ features/calendar/
│  ├─ CalendarPage.tsx
│  ├─ components/
│  │  ├─ CalendarToolbar.tsx
│  │  ├─ CalendarFiltersBar.tsx
│  │  ├─ MonthView.tsx
│  │  ├─ MonthWeekdayHeader.tsx
│  │  ├─ MonthDayCell.tsx
│  │  ├─ CalendarItemChip.tsx
│  │  ├─ DayOverflowPopover.tsx
│  │  ├─ AgendaView.tsx
│  │  ├─ AgendaDayGroup.tsx
│  │  ├─ AgendaTaskRow.tsx
│  │  ├─ AgendaEventRow.tsx
│  │  ├─ DayDetailPanel.tsx
│  │  ├─ TaskCard.tsx
│  │  ├─ EventRow.tsx
│  │  ├─ TaskFormDialog.tsx
│  │  ├─ EventFormDialog.tsx
│  │  ├─ StatusProgressControl.tsx
│  │  ├─ AttachmentDropzone.tsx
│  │  └─ AttachmentList.tsx
│  ├─ hooks/
│  │  ├─ useMonthData.ts
│  │  ├─ useAgendaData.ts
│  │  ├─ useDayData.ts
│  │  └─ useTaskMutations.ts
│  ├─ lib/
│  │  ├─ monthCells.ts
│  │  ├─ agendaGroups.ts
│  │  └─ colors.ts                 # category/status → PastelTone
│  ├─ api.ts
│  └─ types.ts
├─ store/calendarStore.ts
├─ components/
│  ├─ file/{FileViewerDialog,MarkdownEditor,OfficeViewer,FileKindIcon}.tsx
│  ├─ ui/{ProgressBar,ConfirmDialog,Toast,Skeleton,Popover,SegmentedControl}.tsx
│  └─ task/TaskFormDialog.tsx      # re-export dùng chung với Dashboard
├─ lib/{db,date,task,format,validators}.ts
├─ types/{common,task,event,document}.ts
└─ styles/tokens.css
```

> `TaskFormDialog` đặt tại `features/calendar/components/` và được Dashboard import qua `components/task/TaskFormDialog.tsx` (re-export) để tránh phụ thuộc chéo feature.

---

## 16. Phụ thuộc & câu hỏi cần duyệt

| # | Vấn đề | Đề xuất | Cần bạn quyết |
| --- | --- | --- | --- |
| 1 | "KPI" được mô hình hoá thế nào? | KPI là `Task` với `type: 'kpi'`; tiến độ % chính là chỉ số KPI | Đồng ý, hay KPI cần trường "mục tiêu/số lượng"? |
| 2 | Sự kiện có phải entity riêng? | Có (`CalendarEvent`), tách khỏi task | Đồng ý? |
| 3 | Task hiện 1 hay 2 ngày trên lưới khi có start + due | v1: chỉ hiện ở `dueDate` (fallback `startDate`) | Đồng ý? |
| 4 | Kéo-thả task sang ngày khác để dời hạn | P1 | Cần ở v1? |
| 5 | Recurring event | P2 | Cần không? |
| 6 | Task không có ngày xử lý sao | Banner "Chưa lên lịch" (P1); v1 cho phép lưu không ngày nhưng không hiện trên lưới | Đồng ý? |
| 7 | Sửa file Office trong panel | Chỉ `.md` sửa; Office xem (theo spec 01) | Đồng ý? |
| 8 | Giới hạn file | 50 MB/file, 10 file/task | Cần điều chỉnh? |
| 9 | Đồng bộ URL (`?view=`, `?date=`) | v1 hỗ trợ `date`; `view` P1 | Đồng ý? |
| 10 | Màu chip theo category hay theo trạng thái? | Nền theo category, chấm/nhãn theo trạng thái | Đồng ý? |

---

## 17. Định nghĩa hoàn thành (DoD)

1. Spec được duyệt, các câu hỏi §16 có câu trả lời.
2. Interface §4 nằm trong `src/types/` và `src/features/calendar/types.ts`.
3. Component §7 tồn tại đúng đường dẫn, props khớp §8.
4. Quy tắc trạng thái/tiến độ §4.4 có unit test.
5. Acceptance criteria §14 pass.
6. Dashboard cập nhật realtime khi Calendar mutation (kiểm tra thủ công bằng 2 tab).
