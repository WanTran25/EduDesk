import type { ReactNode } from 'react'

type PlaceholderProps = {
  title: string
  children: ReactNode
}

/**
 * Chỗ trống có chủ đích cho từng module, thay cho nội dung chưa được dựng.
 */
export function Placeholder({ title, children }: PlaceholderProps) {
  return (
    <section className="mt-10 rounded-2xl border border-dashed border-line bg-surface/70 p-6 sm:p-8">
      <h2 className="text-sm font-semibold text-ink">{title}</h2>
      <p className="mt-2 max-w-prose text-sm leading-relaxed text-muted">
        {children}
      </p>
    </section>
  )
}
