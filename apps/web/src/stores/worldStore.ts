// ==========================================
// @poyb/web — World Store
// Reactive world state bridging engine → React
// ==========================================

import { create } from 'zustand';
import type { GameWorld } from '@poyb/shared';
import { DEFAULT_WORLD } from '@poyb/shared';

interface WorldState {
  world: GameWorld;
  streamHTML: string;
  isStreaming: boolean;
  gameActive: boolean;

  // Actions
  setWorld: (world: GameWorld) => void;
  updateWorld: (updater: (w: GameWorld) => GameWorld) => void;
  setStreamHTML: (html: string) => void;
  appendStreamHTML: (html: string) => void;
  setStreaming: (v: boolean) => void;
  setGameActive: (v: boolean) => void;
  reset: () => void;
}

export const useWorldStore = create<WorldState>((set) => ({
  world: structuredClone(DEFAULT_WORLD),
  streamHTML: '',
  isStreaming: false,
  gameActive: false,

  setWorld: (world) => set({ world }),
  updateWorld: (updater) => set((s) => ({ world: updater(s.world) })),
  setStreamHTML: (html) => set({ streamHTML: html }),
  appendStreamHTML: (html) => set((s) => ({ streamHTML: s.streamHTML + html })),
  setStreaming: (v) => set({ isStreaming: v }),
  setGameActive: (v) => set({ gameActive: v }),

  reset: () =>
    set({
      world: structuredClone(DEFAULT_WORLD),
      streamHTML: '',
      isStreaming: false,
      gameActive: false,
    }),
}));
