import Dexie, { type Table } from 'dexie'

import type {
  CalendarEvent,
  DocumentBlob,
  DocumentMeta,
  ID,
  ISODate,
  Task,
} from '@/types'

/**
 * IndexedDB của EduDesk Local.
 *
 * Mọi dữ liệu domain nằm ở đây; React đọc qua `useLiveQuery` (dexie-react-hooks)
 * chứ không copy sang Zustand. Zustand chỉ giữ UI state.
 *
 * Index chính:
 * - `tasks`: theo trạng thái/loại/phân loại, theo `dueDate`/`startDate` (lịch),
 *   theo `updatedAt` (sắp xếp gần cập nhật), multi-entry cho tags và file đính kèm.
 * - `events`: theo `date` (dựng lưới tháng/agenda), theo `type`, `taskId`, `updatedAt`.
 * - `documents`: theo `name` (sắp xếp A→Z) và `createdAt`/`updatedAt`/`lastOpenedAt`
 *   (các kiểu sắp xếp theo thời gian). Blob để bảng riêng cho nhẹ.
 */
export class EduDeskDB extends Dexie {
  tasks!: Table<Task, ID>
  events!: Table<CalendarEvent, ID>
  documents!: Table<DocumentMeta, ID>
  documentBlobs!: Table<DocumentBlob, ID>

  constructor() {
    super('edudesk')

    this.version(1).stores({
      tasks:
        'id, status, type, category, dueDate, startDate, updatedAt, *attachmentIds, *tags',
      events: 'id, date, type, taskId, updatedAt',
      documents:
        'id, name, kind, updatedAt, createdAt, lastOpenedAt, *taskIds, *tags',
      documentBlobs: 'id',
    })
  }
}

export const db = new EduDeskDB()

/* Các truy vấn hay dùng, gói lại để feature không phải nhớ tên index. */

/** Task đến hạn trong khoảng ngày (bao gồm hai đầu), sắp tăng dần theo hạn. */
export function tasksDueBetween(from: ISODate, to: ISODate): Promise<Task[]> {
  return db.tasks.where('dueDate').between(from, to, true, true).toArray()
}

/** Sự kiện trong khoảng ngày (bao gồm hai đầu), sắp tăng dần theo ngày. */
export function eventsBetween(
  from: ISODate,
  to: ISODate,
): Promise<CalendarEvent[]> {
  return db.events.where('date').between(from, to, true, true).toArray()
}

/** Metadata tài liệu, mặc định mới cập nhật trước. Không kèm blob. */
export function listDocuments(): Promise<DocumentMeta[]> {
  return db.documents.orderBy('updatedAt').reverse().toArray()
}
