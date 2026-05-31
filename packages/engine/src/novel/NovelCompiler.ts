// ==========================================
// @poyb/engine — NovelCompiler (Phase 2)
// Dual-output pipeline: game text → literary prose
// Auto-chapter detection, AI title generation
// ==========================================

import type { Chapter, NovelState } from '@poyb/shared';

export class NovelCompiler {
  private state: NovelState = {
    chapters: [],
    currentChapterDraft: '',
    title: '',
    totalWordCount: 0,
  };

  private lastBreakTurn = 0;
  private currentChapterStartTurn = 1;
  private chapterKeyEvents: string[] = [];

  get novel(): NovelState {
    return this.state;
  }

  /** Append a [NOVEL] chunk to the current chapter draft. */
  appendNovelChunk(chunk: string, turn: number): void {
    this.state.currentChapterDraft += chunk + '\n\n';
    this.state.totalWordCount += chunk.length;
  }

  /** Check if a chapter break should occur based on heuristics. */
  shouldBreakChapter(turn: number, flags: Record<string, unknown>, timelineEvent?: string): boolean {
    const turnsSinceBreak = turn - this.lastBreakTurn;

    // Track key events for chapter summary
    if (timelineEvent) {
      this.chapterKeyEvents.push(timelineEvent);
      if (this.chapterKeyEvents.length > 20) this.chapterKeyEvents = this.chapterKeyEvents.slice(-20);
    }

    // Break after ~10 turns
    if (turnsSinceBreak >= 10) return true;

    // Break on major flag changes
    const majorFlags = ['bossDefeated', 'chapterEnd', 'locationChanged', 'majorDiscovery', 'areaCleared'];
    for (const flag of majorFlags) {
      if (flags[flag]) return true;
    }

    // Break if current draft exceeds ~2000 chars
    if (this.state.currentChapterDraft.length > 2000) return true;

    return false;
  }

  /**
   * Build the AI prompt for chapter title and summary generation.
   * The caller (GameService/AIAdapter) should invoke this via AI.
   */
  buildChapterTitlePrompt(): string {
    return `你是一位文学编辑。请为以下小说章节草稿生成：
1. 一个富有文学感的中文章节标题（8-15字）
2. 一段简短摘要（30字以内）

返回JSON格式：{"title":"章节标题","summary":"章节摘要"}

章节草稿：
${this.state.currentChapterDraft.slice(0, 1500)}`;
  }

  /** Parse AI response into chapter title + summary. */
  parseChapterTitle(raw: string): { title: string; summary: string } {
    try {
      let j = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
      j = j.substring(j.indexOf('{'), j.lastIndexOf('}') + 1);
      const d = JSON.parse(j);
      return { title: d.title || `第${this.state.chapters.length + 1}章`, summary: d.summary || '' };
    } catch {
      return { title: `第${this.state.chapters.length + 1}章`, summary: '' };
    }
  }

  /** Create a new chapter from the current draft. Returns the finalized chapter. */
  finalizeChapter(title: string, summary: string, endTurn: number): Chapter {
    const chapter: Chapter = {
      number: this.state.chapters.length + 1,
      title,
      content: this.state.currentChapterDraft.trim(),
      summary,
      startTurn: this.currentChapterStartTurn,
      endTurn,
      keyEvents: [...this.chapterKeyEvents],
    };

    this.state.chapters = [...this.state.chapters, chapter];
    this.state.currentChapterDraft = '';

    // Reset chapter tracking
    this.lastBreakTurn = endTurn;
    this.currentChapterStartTurn = endTurn + 1;
    this.chapterKeyEvents = [];

    return chapter;
  }

  /** Generate a complete novel HTML for export. */
  compileNovelHTML(worldName: string): string {
    const chaptersHTML = this.state.chapters
      .map(
        (ch) => `
      <section class="chapter">
        <h2>${ch.number}. ${ch.title}</h2>
        <p class="summary">${ch.summary}</p>
        <div class="content">${ch.content.replace(/\n/g, '<br>')}</div>
      </section>`,
      )
      .join('\n');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>《${this.state.title || worldName}》</title>
  <style>
    body { background: #f5f0e8; color: #2c1810; font-family: 'Noto Serif SC', serif; max-width: 780px; margin: 0 auto; padding: 40px 20px 80px; }
    .cover { text-align: center; padding: 100px 0 60px; border-bottom: 2px solid #8b7355; margin-bottom: 40px; }
    h1 { font-size: 42px; letter-spacing: 6px; }
    .chapter { margin: 40px 0; }
    h2 { color: #4a3728; border-bottom: 1px solid #d4c5a9; padding-bottom: 6px; }
    .summary { color: #8b7355; font-style: italic; margin-bottom: 16px; }
    .content { line-height: 2; text-indent: 2em; }
  </style>
</head>
<body>
  <div class="cover"><h1>《${this.state.title || worldName}》</h1></div>
  ${chaptersHTML}
</body>
</html>`;
  }

  setTitle(title: string): void {
    this.state.title = title;
  }

  reset(): void {
    this.state = { chapters: [], currentChapterDraft: '', title: '', totalWordCount: 0 };
    this.lastBreakTurn = 0;
    this.currentChapterStartTurn = 1;
    this.chapterKeyEvents = [];
  }

  restore(state: NovelState, lastBreakTurn = 0, chapterStartTurn = 1): void {
    this.state = state;
    this.lastBreakTurn = lastBreakTurn;
    this.currentChapterStartTurn = chapterStartTurn;
  }
}
