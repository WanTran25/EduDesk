/**
 * Nguồn chuẩn cho toàn bộ kiểu dữ liệu của EduDesk Local.
 *
 * Tham chiếu:
 * - specs/01-dashboard-spec.md §4 (mô hình dữ liệu canonical), §5 (view model Dashboard)
 * - specs/02-calendar-spec.md §4 (mô hình dữ liệu, quy ước trạng thái)
 *
 * Ghi chú: spec gợi ý tách thành common/task/event/document.ts. Ở bước nền dữ liệu
 * này, tất cả được gom về một file để tránh import chằng chịt; khi số kiểu tăng lên
 * có thể tách lại mà không đổi tên export.
 */

/* -------------------------------------------------------------------------- */
/* 1. Kiểu cơ bản                                                              */
/* -------------------------------------------------------------------------- */

/** UUID v4 sinh bằng `crypto.randomUUID()`. */
export type ID = string

/** Ngày địa phương dạng `"YYYY-MM-DD"`. Không dùng `toISOString()` để lấy ngày. */
export type ISODate = string

/** Thời điểm ISO 8601 đầy đủ, vd `"2026-12-12T14:30:00.000Z"`. */
export type ISODateTime = string

/** Sáu tông màu pastel dùng cho chip, chấm trạng thái và biểu đồ. */
export type PastelTone =
  | 'mint'
  | 'lilac'
  | 'peach'
  | 'sky'
  | 'butter'
  | 'rose'

export type SortDirection = 'asc' | 'desc'

/* -------------------------------------------------------------------------- */
/* 2. Task / KPI                                                               */
/* -------------------------------------------------------------------------- */

export type TaskType = 'task' | 'kpi'

/**
 * Trạng thái lưu trong DB. "Quá hạn" là trạng thái SUY RA từ `dueDate`/`dueTime`,
 * không bao giờ được ghi vào `status`.
 */
export type TaskStatus = 'todo' | 'in_progress' | 'done'

export type TaskPriority = 'low' | 'medium' | 'high'

/** Phân loại công việc, cũng là khoá ánh xạ sang màu pastel. */
export type TaskCategory =
  | 'lesson-plan' // Giáo án
  | 'report' // Báo cáo
  | 'observation' // Dự giờ
  | 'meeting' // Họp
  | 'admin' // Hành chính
  | 'personal' // Cá nhân

export interface Task {
  id: ID
  title: string
  /** Chuỗi rỗng `""` nếu người dùng không nhập. */
  description: string
  /** KPI được mô hình hoá là Task với `type: 'kpi'`. */
  type: TaskType
  status: TaskStatus
  /** 0..100, số nguyên. */
  progress: number
  priority: TaskPriority
  category: TaskCategory

  startDate: ISODate | null
  /** Ngày đến hạn, dùng để index và query lịch. */
  dueDate: ISODate | null
  /** `"14:30"`, hoặc `null` nghĩa là cả ngày. */
  dueTime: string | null

  /** Chỉ có giá trị khi `status === 'done'`. */
  completedAt: ISODateTime | null
  /** Trỏ tới `DocumentMeta.id`. */
  attachmentIds: ID[]
  tags: string[]

  createdAt: ISODateTime
  updatedAt: ISODateTime
}

/* -------------------------------------------------------------------------- */
/* 3. Sự kiện lịch                                                             */
/* -------------------------------------------------------------------------- */

export type EventType = 'meeting' | 'exam' | 'deadline' | 'reminder' | 'other'

export interface CalendarEvent {
  id: ID
  title: string
  description: string
  /** Ngày địa phương `"YYYY-MM-DD"`. */
  date: ISODate
  allDay: boolean
  /** `"08:00"`, `null` khi cả ngày. */
  startTime: string | null
  /** `"09:30"`, `null` khi cả ngày. Phải sau `startTime` nếu cùng ngày. */
  endTime: string | null
  type: EventType
  /** Liên kết tuỳ chọn tới một Task. */
  taskId: ID | null
  createdAt: ISODateTime
  updatedAt: ISODateTime
}

/* -------------------------------------------------------------------------- */
/* 4. Tài liệu                                                                 */
/* -------------------------------------------------------------------------- */

export type FileKind = 'docx' | 'xlsx' | 'pptx' | 'md'

/**
 * Metadata của file, tách khỏi blob để bảng tài liệu không phải tải hàng chục MB
 * khi chỉ cần hiển thị tên, loại, kích thước, thời gian cập nhật.
 */
export interface DocumentMeta {
  id: ID
  /** Tên hiển thị, vd "Giáo án Toán 4". */
  name: string
  /** Tên file gốc, vd "giao-an-toan-4.docx". */
  fileName: string
  kind: FileKind
  mimeType: string
  /** Kích thước tính bằng byte. */
  size: number
  /** Các task đang đính kèm file này. */
  taskIds: ID[]
  tags: string[]

  createdAt: ISODateTime
  updatedAt: ISODateTime
  lastOpenedAt: ISODateTime | null
}

/** Nội dung nhị phân của file, khoá chính trùng `DocumentMeta.id`. */
export interface DocumentBlob {
  id: ID
  blob: Blob
}

/** Tên gọi tắt cho metadata file khi trao đổi trong code UI. */
export type DocumentFile = DocumentMeta

/* -------------------------------------------------------------------------- */
/* 5. View model Dashboard                                                     */
/* -------------------------------------------------------------------------- */

export interface TaskStats {
  total: number
  todo: number
  inProgress: number
  done: number
  /** Task đã `done` không bao giờ bị tính là quá hạn. */
  overdue: number
  /** 0..100, đã làm tròn. */
  completionRate: number
}

export interface UpcomingItem {
  /** `taskId` hoặc `eventId`. */
  id: ID
  kind: 'task' | 'event'
  title: string
  date: ISODate
  /** `null` = cả ngày. */
  time: string | null
  taskStatus: TaskStatus | null
  /** Chỉ task mới có. */
  progress: number | null
  category: TaskCategory | null
  priority: TaskPriority | null
  isOverdue: boolean
}

export type FileSortField = 'name' | 'updatedAt' | 'size' | 'kind'

export interface FileSort {
  field: FileSortField
  direction: SortDirection
}

/* -------------------------------------------------------------------------- */
/* 6. Giao diện                                                                */
/* -------------------------------------------------------------------------- */

/** Lựa chọn người dùng đặt trong Settings. */
export type ThemePreference = 'light' | 'dark' | 'system'

/** Theme thực tế đang áp dụng lên `<html data-theme="...">`. */
export type ResolvedTheme = 'light' | 'dark'
