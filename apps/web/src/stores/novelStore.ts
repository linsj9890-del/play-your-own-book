// ==========================================
// @poyb/web — Novel Store
// Reactive novel state bridging engine → React
// ==========================================

import { create } from 'zustand';
import type { Chapter, NovelState } from '@poyb/shared';

interface NovelStoreState {
  chapters: Chapter[];
  currentDraft: string;
  title: string;
  totalWordCount: number;

  setChapters: (chapters: Chapter[]) => void;
  setCurrentDraft: (draft: string) => void;
  setTitle: (title: string) => void;
  setTotalWordCount: (count: number) => void;
  syncFromEngine: (state: NovelState) => void;
  reset: () => void;
}

export const useNovelStore = create<NovelStoreState>((set) => ({
  chapters: [],
  currentDraft: '',
  title: '',
  totalWordCount: 0,

  setChapters: (chapters) => set({ chapters }),
  setCurrentDraft: (draft) => set({ currentDraft: draft }),
  setTitle: (title) => set({ title }),
  setTotalWordCount: (count) => set({ totalWordCount: count }),

  syncFromEngine: (state) =>
    set({
      chapters: state.chapters,
      currentDraft: state.currentChapterDraft,
      title: state.title,
      totalWordCount: state.totalWordCount,
    }),

  reset: () =>
    set({
      chapters: [],
      currentDraft: '',
      title: '',
      totalWordCount: 0,
    }),
}));
