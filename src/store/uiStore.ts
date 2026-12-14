import { create } from 'zustand'

type UIState = {
  sidebarOpen: boolean
  openSidebar: () => void
  closeSidebar: () => void
}

/**
 * State giao diện dùng chung. Chỉ chứa trạng thái khung (drawer điều hướng),
 * chưa có dữ liệu nghiệp vụ nào ở bước này.
 */
export const useUIStore = create<UIState>((set) => ({
  sidebarOpen: false,
  openSidebar: () => set({ sidebarOpen: true }),
  closeSidebar: () => set({ sidebarOpen: false }),
}))
