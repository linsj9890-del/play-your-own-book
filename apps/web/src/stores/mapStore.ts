// ==========================================
// @poyb/web — Map Store
// Reactive map state for Canvas rendering
// ==========================================

import { create } from 'zustand';
import type { MapState } from '@poyb/shared';

interface MapStoreState {
  map: MapState | null;

  setMap: (map: MapState) => void;
  reset: () => void;
}

export const useMapStore = create<MapStoreState>((set) => ({
  map: null,

  setMap: (map) => set({ map: { ...map } }),
  reset: () => set({ map: null }),
}));
