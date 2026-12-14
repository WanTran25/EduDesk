import { PageHeader } from '@/components/PageHeader'
import { Placeholder } from '@/components/Placeholder'

export function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Tổng quan"
        lede="Bức tranh một tuần thực tập: việc nào đang chạy, tài liệu nào vừa cập nhật, sắp tới có gì."
      />
      <Placeholder title="Khu vực widget">
        Biểu đồ tiến độ, danh sách sự kiện ba ngày tới và bảng tài liệu sẽ nằm ở đây.
        Bước này mới có khung giao diện, chưa có dữ liệu.
      </Placeholder>
    </>
  )
}
