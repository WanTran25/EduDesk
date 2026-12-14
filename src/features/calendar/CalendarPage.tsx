import { PageHeader } from '@/components/PageHeader'
import { Placeholder } from '@/components/Placeholder'

export function CalendarPage() {
  return (
    <>
      <PageHeader
        title="Lịch & công việc"
        lede="Sắp lịch dạy, KPI thực tập và deadline nộp báo cáo trên cùng một mặt phẳng."
      />
      <Placeholder title="Lịch tháng & agenda">
        Lịch dạng lưới, danh sách theo ngày và panel chi tiết sẽ được dựng ở bước sau.
        CRUD task, thanh tiến độ và đính kèm file chưa được nối.
      </Placeholder>
    </>
  )
}
