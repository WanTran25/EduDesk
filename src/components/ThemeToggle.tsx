import { MonitorIcon, MoonIcon, SunIcon } from '@/components/icons'
import { useUIStore } from '@/store/uiStore'
import type { ThemePreference } from '@/types'

const options: {
  value: ThemePreference
  label: string
  icon: typeof SunIcon
}[] = [
  { value: 'light', label: 'Sáng', icon: SunIcon },
  { value: 'dark', label: 'Tối', icon: MoonIcon },
  { value: 'system', label: 'Hệ thống', icon: MonitorIcon },
]

export function ThemeToggle() {
  const theme = useUIStore((state) => state.theme)
  const setTheme = useUIStore((state) => state.setTheme)

  return (
    <div>
      <p id="theme-toggle-label" className="mb-2 text-xs text-board-muted">
        Giao diện
      </p>
      <div
        role="group"
        aria-labelledby="theme-toggle-label"
        className="grid grid-cols-3 gap-1 rounded-xl border border-board-ink/15 bg-board-ink/5 p-1"
      >
        {options.map(({ value, label, icon: Icon }) => {
          const isActive = theme === value
          return (
            <button
              key={value}
              type="button"
              onClick={() => setTheme(value)}
              aria-pressed={isActive}
              className={`flex items-center justify-center gap-1 rounded-lg px-1.5 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-board-ink text-board'
                  : 'text-board-muted hover:bg-board-ink/10 hover:text-board-ink'
              }`}
            >
              <Icon className="size-3.5 shrink-0" />
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
