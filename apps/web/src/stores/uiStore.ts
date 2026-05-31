// ==========================================
// @poyb/web — UI Store
// Active view, sidebar, modals, loading state
// ==========================================

import { create } from 'zustand';

export type ActiveView = 'game' | 'novel' | 'map' | 'causal';

interface UIState {
  activeView: ActiveView;
  sidebarOpen: boolean;
  loading: boolean;
  epicModalOpen: boolean;
  eyeAnimation: boolean;
  error: string | null;

  setActiveView: (view: ActiveView) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setLoading: (v: boolean) => void;
  setEpicModalOpen: (v: boolean) => void;
  setEyeAnimation: (v: boolean) => void;
  setError: (msg: string | null) => void;
  reset: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  activeView: 'game',
  sidebarOpen: true,
  loading: false,
  epicModalOpen: false,
  eyeAnimation: false,
  error: null,

  setActiveView: (view) => set({ activeView: view }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  setLoading: (v) => set({ loading: v }),
  setEpicModalOpen: (v) => set({ epicModalOpen: v }),
  setEyeAnimation: (v) => set({ eyeAnimation: v }),
  setError: (msg) => set({ error: msg }),
  reset: () =>
    set({
      activeView: 'game',
      sidebarOpen: true,
      loading: false,
      epicModalOpen: false,
      eyeAnimation: false,
      error: null,
    }),
}));
