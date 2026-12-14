type PageHeaderProps = {
  title: string
  lede: string
}

export function PageHeader({ title, lede }: PageHeaderProps) {
  return (
    <header className="max-w-2xl">
      <h1 className="font-display text-[clamp(1.9rem,4vw,2.5rem)] leading-[1.12] font-medium tracking-[-0.015em]">
        {title}
      </h1>
      <p className="mt-3 text-[0.95rem] leading-relaxed text-muted">{lede}</p>
    </header>
  )
}
