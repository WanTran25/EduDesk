import { PageHeader } from '@/components/PageHeader'
import { Placeholder } from '@/components/Placeholder'

export function AiHubPage() {
  return (
    <>
      <PageHeader
        title="Trợ lý tài liệu"
        lede="Đưa giáo án thô vào, nhận lại báo cáo thực tập đúng form, rồi xuất ra file."
      />
      <Placeholder title="Khu vực xử lý tài liệu">
        Tải file, parse sang Markdown và xuất .docx sẽ nằm ở đây. Chưa gọi API AI nào
        ở bước này.
      </Placeholder>
    </>
  )
}
