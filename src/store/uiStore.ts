import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { ResolvedTheme, ThemePreference } from '@/types'

const THEME_STORAGE_KEY = 'edudesk.ui' // index.html đọc cùng key để chặn nháy theme
const DARK_QUERY = '(prefers-color-scheme: dark)'
const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#f2f5f0',
  dark: '#101815',
}

type UIState = {
  sidebarOpen: boolean
  /** Lựa chọn của người dùng, lưu vào localStorage. */
  theme: ThemePreference
  /** Theme đang thực sự áp dụng (đã giải quyết 'system'). */
  resolvedTheme: ResolvedTheme

  openSidebar: () => void
  closeSidebar: () => void
  setTheme: (theme: ThemePreference) => void
  toggleTheme: () => void
}

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia(DARK_QUERY).matches
  )
}

export function resolveTheme(theme: ThemePreference): ResolvedTheme {
  if (theme === 'system') return systemPrefersDark() ? 'dark' : 'light'
  return theme
}

/** Ghi theme lên `<html data-theme>` và đồng bộ color-scheme/meta theme-color. */
function applyTheme(theme: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(theme)

  if (typeof document !== 'undefined') {
    const root = document.documentElement
    root.dataset.theme = resolved
    root.style.colorScheme = resolved
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_COLORS[resolved])
  }

  return resolved
}

/**
 * State giao diện dùng chung.
 *
 * Chỉ chứa UI state: drawer điều hướng và theme. Dữ liệu domain (task, event,
 * document) nằm trong IndexedDB và đọc qua `useLiveQuery`, không copy vào đây.
 *
 * `theme` được persist vào localStorage (key `edudesk.ui`); `sidebarOpen` và
 * `resolvedTheme` không persist.
 */
export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      sidebarOpen: false,
      theme: 'system',
      resolvedTheme: resolveTheme('system'),

      openSidebar: () => set({ sidebarOpen: true }),
      closeSidebar: () => set({ sidebarOpen: false }),

      setTheme: (theme) => set({ theme, resolvedTheme: applyTheme(theme) }),

      toggleTheme: () => {
        const next: ThemePreference =
          get().resolvedTheme === 'dark' ? 'light' : 'dark'
        get().setTheme(next)
      },
    }),
    {
      name: THEME_STORAGE_KEY,
      version: 1,
      partialize: (state) => ({ theme: state.theme }),
    },
  ),
)

let systemListenerAttached = false

/**
 * Áp dụng theme đã lưu ngay khi app khởi động và theo dõi thay đổi theme hệ
 * thống khi người dùng chọn "Hệ thống". Gọi một lần trong `main.tsx`.
 */
export function initTheme(): void {
  useUIStore.setState({ resolvedTheme: applyTheme(useUIStore.getState().theme) })

  if (systemListenerAttached || typeof window === 'undefined') return
  systemListenerAttached = true

  window.matchMedia(DARK_QUERY).addEventListener('change', () => {
    if (useUIStore.getState().theme !== 'system') return
    useUIStore.setState({ resolvedTheme: applyTheme('system') })
  })
}
