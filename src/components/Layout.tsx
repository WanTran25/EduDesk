import { Outlet } from 'react-router-dom'

import { Sidebar } from '@/components/Sidebar'
import { MenuIcon } from '@/components/icons'
import { useUIStore } from '@/store/uiStore'

export function Layout() {
  const openSidebar = useUIStore((state) => state.openSidebar)

  return (
    <div className="min-h-dvh bg-paper">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:text-ink focus:shadow-lg"
      >
        Tới nội dung chính
      </a>

      <Sidebar />

      <div className="lg:pl-[17rem]">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={openSidebar}
            aria-label="Mở thanh điều hướng"
            className="grid size-9 place-items-center rounded-lg border border-line bg-surface text-ink transition-colors hover:bg-paper"
          >
            <MenuIcon className="size-[1.1rem]" />
          </button>
          <span className="font-display text-base">EduDesk</span>
        </header>

        <main id="main" className="paper-grid min-h-[calc(100dvh-3.25rem)]">
          <div className="mx-auto w-full max-w-5xl px-5 pt-10 pb-10 sm:px-8 lg:min-h-dvh lg:px-12 lg:pt-16 lg:pb-14">
            <Outlet />
            <footer className="mt-20 border-t border-line pt-4 text-xs text-muted">
              Bản khung giao diện, chưa kết nối dữ liệu.
            </footer>
          </div>
        </main>
      </div>
    </div>
  )
}
