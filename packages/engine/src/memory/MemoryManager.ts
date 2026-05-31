// ==========================================
// @poyb/engine — MemoryManager
// Context compression and memory management
// ==========================================

import type { Message } from '@poyb/shared';
import { COMPRESSION_THRESHOLD, COMPRESSION_KEEP_RECENT } from '@poyb/shared';
import { MEMORY_COMPRESSION_PROMPT } from '@poyb/shared';

export interface MemoryManagerConfig {
  compressionThreshold?: number;  // Messages before compression triggers
  keepRecent?: number;            // Recent messages to keep raw
}

export class MemoryManager {
  private config: Required<MemoryManagerConfig>;
  private compressionCount = 0;

  constructor(config: MemoryManagerConfig = {}) {
    this.config = {
      compressionThreshold: config.compressionThreshold ?? COMPRESSION_THRESHOLD,
      keepRecent: config.keepRecent ?? COMPRESSION_KEEP_RECENT,
    };
  }

  /**
   * Check if compression is needed based on history length.
   */
  needsCompression(historyLength: number): boolean {
    return historyLength >= this.config.compressionThreshold;
  }

  /**
   * Split history into "old" (to compress) and "recent" (to keep raw).
   */
  splitHistory(history: Message[]): { oldMessages: Message[]; recentMessages: Message[] } {
    const splitPoint = Math.max(0, history.length - this.config.keepRecent);
    return {
      oldMessages: history.slice(0, splitPoint),
      recentMessages: history.slice(splitPoint),
    };
  }

  /**
   * Compress old messages into a summary using an external AI call.
   * The actual AI call is delegated to the caller via the callback.
   */
  async compressHistory(
    oldMessages: Message[],
    compressFn: (systemPrompt: string, messages: Message[]) => Promise<string>,
    existingMemory?: string,
  ): Promise<string> {
    const compressed = await compressFn(MEMORY_COMPRESSION_PROMPT, oldMessages);

    const newMemory = existingMemory
      ? `${existingMemory}\n${compressed}`
      : compressed;

    this.compressionCount++;
    return newMemory;
  }

  /**
   * Assemble the full context for the next AI call.
   */
  assembleContext(
    memory: string | undefined,
    recentMessages: Message[],
    systemPrompt: string,
    userMessage: string,
  ): Message[] {
    const messages: Message[] = [];

    // If there's compressed memory, embed it as a system-level context note
    if (memory) {
      const enrichedSystem = `${systemPrompt}\n\n## 长期记忆\n${memory}`;
      messages.push({ role: 'system', content: enrichedSystem });
    }

    messages.push(...recentMessages);
    messages.push({ role: 'user', content: userMessage });

    return messages;
  }

  get stats() {
    return { compressionCount: this.compressionCount };
  }

  reset(): void {
    this.compressionCount = 0;
  }
}
