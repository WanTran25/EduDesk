import { Link, NavLink } from 'react-router-dom'

import {
  BookIcon,
  CalendarIcon,
  CloseIcon,
  GridIcon,
  SparklesIcon,
} from '@/components/icons'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useUIStore } from '@/store/uiStore'

const navItems = [
  { to: '/', label: 'Tổng quan', icon: GridIcon, end: true },
  { to: '/calendar', label: 'Lịch & công việc', icon: CalendarIcon, end: false },
  { to: '/ai-hub', label: 'Trợ lý tài liệu', icon: SparklesIcon, end: false },
]

export function Sidebar() {
  const sidebarOpen = useUIStore((state) => state.sidebarOpen)
  const closeSidebar = useUIStore((state) => state.closeSidebar)

  return (
    <>
      <div
        aria-hidden="true"
        onClick={closeSidebar}
        className={`fixed inset-0 z-30 bg-ink/45 transition-opacity duration-300 lg:hidden ${
          sidebarOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        className={`board-surface fixed inset-y-0 left-0 z-40 flex w-[17rem] flex-col overflow-y-auto px-4 py-6 text-board-ink transition-transform duration-300 ease-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/"
            onClick={closeSidebar}
            className="flex min-w-0 items-center gap-3 rounded-xl"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-board-ink/25 bg-board-ink/10">
              <BookIcon className="size-5" />
            </span>
            <span className="min-w-0">
              <span className="block font-display text-[1.15rem] leading-none">
                EduDesk
              </span>
              <span className="mt-1.5 block text-[0.7rem] text-board-muted">
                Bàn học cá nhân
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={closeSidebar}
            aria-label="Đóng thanh điều hướng"
            className="grid size-9 shrink-0 place-items-center rounded-lg text-board-muted transition-colors hover:bg-board-ink/10 hover:text-board-ink lg:hidden"
          >
            <CloseIcon className="size-[1.1rem]" />
          </button>
        </div>

        <nav aria-label="Điều hướng chính" className="mt-10 flex-1">
          <ul className="space-y-1">
            {navItems.map(({ to, label, icon: NavIcon, end }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={end}
                  onClick={closeSidebar}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-board-ink text-board'
                        : 'text-board-muted hover:bg-board-ink/10 hover:text-board-ink'
                    }`
                  }
                >
                  <NavIcon className="size-[1.15rem] shrink-0" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-6 space-y-4 border-t border-board-ink/15 pt-5">
          <ThemeToggle />
          <div className="space-y-3">
            <p className="flex items-start gap-2 text-xs leading-relaxed text-board-muted">
              <span
                aria-hidden="true"
                className="mt-[0.3rem] size-1.5 shrink-0 rounded-full bg-board-ink/60"
              />
              Dữ liệu chỉ lưu trên máy này.
            </p>
            <p className="text-xs text-board-muted/70">Bản khung v0.1</p>
          </div>
        </div>
      </aside>
    </>
  )
}
