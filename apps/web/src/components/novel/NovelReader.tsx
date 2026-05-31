// ==========================================
// @poyb/web — NovelReader
// Paginated novel display with chapter navigation
// ==========================================

import { useState, useMemo } from 'react';
import type { Chapter } from '@poyb/shared';

interface NovelReaderProps {
  chapters: Chapter[];
  currentDraft: string;
  title: string;
  totalWordCount: number;
}

export function NovelReader({ chapters, currentDraft, title, totalWordCount }: NovelReaderProps) {
  const [activeChapter, setActiveChapter] = useState<number | 'draft'>(
    chapters.length > 0 ? chapters.length - 1 : 'draft',
  );

  const displayChapters = useMemo(() => {
    const all: Array<Chapter | { number: number; title: string; content: string; summary: string; isDraft: true }> = [
      ...chapters,
    ];
    if (currentDraft.trim()) {
      all.push({
        number: chapters.length + 1,
        title: `第${chapters.length + 1}章（写作中...）`,
        content: currentDraft,
        summary: '当前章节正在实时生成中',
        isDraft: true,
      });
    }
    return all;
  }, [chapters, currentDraft]);

  const current = activeChapter === 'draft'
    ? displayChapters[displayChapters.length - 1]
    : displayChapters[activeChapter];

  if (displayChapters.length === 0) {
    return (
      <div className="flex-1 flex justify-center items-center text-[var(--color-text-muted)] font-serif">
        <div className="text-center">
          <p className="text-2xl mb-4">📖</p>
          <p>小说正在诞生中...</p>
          <p className="text-xs mt-2">每完成一个章节，这里就会自动出现</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex gap-6 h-full">
      {/* Chapter sidebar */}
      <div className="w-56 border-r border-[#1a1a1a] overflow-y-auto pr-3 flex-shrink-0">
        <div className="text-xs text-[var(--color-theme)] font-serif tracking-wider mb-4 pb-2 border-b border-[#1a1a1a]">
          {title || '未命名之书'}
          <div className="text-[var(--color-text-muted)] font-sans mt-1">
            {displayChapters.length} 章 · {totalWordCount} 字
          </div>
        </div>

        {displayChapters.map((ch, i) => (
          <button
            key={i}
            onClick={() => setActiveChapter('isDraft' in ch ? 'draft' : i)}
            className={`w-full text-left px-3 py-2 text-xs rounded mb-1 transition-colors ${
              ('isDraft' in ch && activeChapter === 'draft') || (!('isDraft' in ch) && activeChapter === i)
                ? 'bg-[rgba(0,240,255,0.1)] text-[var(--color-theme)] border border-[rgba(0,240,255,0.2)]'
                : 'text-[#999] hover:text-white hover:bg-[rgba(255,255,255,0.03)]'
            }`}
          >
            <div className="font-bold truncate">{ch.number}. {ch.title}</div>
            {'isDraft' in ch && <span className="text-[0.65em] text-[#ffaa55]">✦ 实时生成中</span>}
          </button>
        ))}
      </div>

      {/* Chapter content */}
      <div className="flex-1 overflow-y-auto font-serif leading-8 text-[#ccc] px-2">
        {current && (
          <div className="animate-fade-in">
            <h2 className="text-xl text-[var(--color-theme)] font-bold mb-2 tracking-wider">
              {current.number}. {current.title}
            </h2>
            {current.summary && (
              <p className="text-sm text-[var(--color-text-muted)] italic mb-6 pb-4 border-b border-[#1a1a1a]">
                {current.summary}
              </p>
            )}
            <div className="text-[1.05em] whitespace-pre-line">
              {current.content || <span className="text-[#555]">（暂无内容）</span>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
