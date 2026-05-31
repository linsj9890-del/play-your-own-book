// ==========================================
// @poyb/engine — LegacyExporter (Phase 5)
// Export completed worlds for sharing & exploration by others
// ==========================================

import type { GameWorld, WorldLegacyV1, Message, Chapter, MapState } from '@poyb/shared';
import { generateId } from '@poyb/shared';
import type { NPCAgent } from '@poyb/shared';

export interface LegacyExportOptions {
  world: GameWorld;
  history: Message[];
  chapters?: Chapter[];
  map?: MapState;
  npcs?: NPCAgent[];
  authorName?: string;
}

export class LegacyExporter {
  private static CURRENT_FORMAT = '1.0.0';

  /**
   * Create a World Legacy package — a shareable world that another player can explore.
   * The recipient enters the world at a future point in its timeline.
   */
  static createLegacy(options: LegacyExportOptions): WorldLegacyV1 {
    const { world } = options;

    // Extract key events from timeline for the summary
    const keyEvents = world.timeline
      .filter((t) => t.category === 'world_event' || t.category === 'player_action')
      .slice(-20)
      .map((t) => ({ turn: t.turn, label: t.event }));

    // Build legacy
    const legacy: WorldLegacyV1 = {
      formatVersion: this.CURRENT_FORMAT,
      type: 'world_legacy',

      seed: {
        worldRules: world.rules.description,
        narrativeStyle: world.rules.narrativeStyle,
        playerIdentity: world.player.identity,
        playerGoal: world.player.goal,
      },

      story: {
        title: world.metadata.title || '未名者的旅途',
        chapters: (options.chapters || []).map((ch) => ({
          number: ch.number,
          title: ch.title,
          content: ch.content,
          summary: ch.summary,
          startTurn: ch.startTurn,
          endTurn: ch.endTurn,
          keyEvents: ch.keyEvents.slice(0, 5),
        })),
        causalGraphSummary: {
          nodeCount: 0,
          keyEvents,
        },
      },

      map: options.map || {
        tiles: [],
        width: 30,
        height: 20,
        discoveredRegion: [],
        playerPosition: { x: 15, y: 10 },
        locationMarkers: [],
      },

      // Pre-seeded future events that WILL happen if the new player doesn't intervene
      futureTimeline: world.timeline.slice(-5).map((t) => ({
        turn: t.turn,
        timestamp: t.timestamp,
        event: `[预言] ${t.event}`,
        category: 'world_event' as const,
      })),

      author: {
        name: options.authorName || '匿名旅人',
        completedAt: Date.now(),
        turnCount: world.turn,
      },
    };

    return legacy;
  }

  /**
   * Serialize legacy to a compact JSON string for URL embedding.
   */
  static serialize(legacy: WorldLegacyV1): string {
    return JSON.stringify(legacy);
  }

  /**
   * Deserialize legacy from JSON string.
   */
  static deserialize(json: string): WorldLegacyV1 {
    const data = JSON.parse(json) as WorldLegacyV1;
    if (data.type !== 'world_legacy') {
      throw new Error('不是有效的世界遗产格式');
    }
    return data;
  }

  /**
   * Compress legacy to a base64-encoded URL-safe string.
   */
  static toShareString(legacy: WorldLegacyV1): string {
    try {
      const json = JSON.stringify(legacy);
      // Use btoa with encodeURIComponent for Chinese character support
      return btoa(encodeURIComponent(json));
    } catch {
      // Fallback: minimal share data
      const minimal = {
        w: legacy.seed.worldRules,
        s: legacy.seed.narrativeStyle,
        p: legacy.seed.playerIdentity,
        g: legacy.seed.playerGoal,
        t: legacy.story.title,
      };
      return btoa(encodeURIComponent(JSON.stringify(minimal)));
    }
  }

  /**
   * Decompress from a base64-encoded share string.
   */
  static fromShareString(encoded: string): WorldLegacyV1 | null {
    try {
      const json = decodeURIComponent(atob(encoded));
      const data = JSON.parse(json);

      // Detect minimal vs full format
      if (data.type === 'world_legacy') {
        return data as WorldLegacyV1;
      }

      // Reconstruct minimal legacy from seed data
      return {
        formatVersion: '1.0.0',
        type: 'world_legacy',
        seed: {
          worldRules: data.w || '',
          narrativeStyle: data.s || '',
          playerIdentity: data.p || '',
          playerGoal: data.g || '',
        },
        story: {
          title: data.t || '未知世界',
          chapters: [],
          causalGraphSummary: { nodeCount: 0, keyEvents: [] },
        },
        map: {
          tiles: [],
          width: 30,
          height: 20,
          discoveredRegion: [],
          playerPosition: { x: 15, y: 10 },
          locationMarkers: [],
        },
        author: { completedAt: Date.now(), turnCount: 0 },
      };
    } catch {
      return null;
    }
  }

  /**
   * Generate a shareable URL for this legacy.
   */
  static generateShareUrl(legacy: WorldLegacyV1): string {
    const shareStr = this.toShareString(legacy);
    const base = typeof window !== 'undefined' ? window.location.origin : '';
    return `${base}/?legacy=${shareStr}`;
  }

  /**
   * Generate a QR code image URL for the share URL.
   */
  static generateQRCodeUrl(legacy: WorldLegacyV1, size = 200): string {
    const shareUrl = this.generateShareUrl(legacy);
    return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(shareUrl)}`;
  }

  /**
   * Build the AI prompt for generating the "future timeline"
   * that a new player will encounter when exploring this legacy world.
   */
  static buildFutureTimelinePrompt(legacy: WorldLegacyV1, timeSkipYears: number): string {
    return `你是一个世界模拟器。以下世界已经存在，但时间过去了 ${timeSkipYears} 年。

原世界法则：${legacy.seed.worldRules}
叙事风格：${legacy.seed.narrativeStyle}
原主角：${legacy.seed.playerIdentity}（执念：${legacy.seed.playerGoal}）

原主角的旅程已经结束。${timeSkipYears} 年后的现在，世界发生了哪些变化？
- 旧主角的传说如何被记住？
- 世界格局如何变迁？
- 有什么新的威胁或机遇出现？

请以第三人称叙述（150字以内），描述新玩家进入这个世界时会看到的场景。`;
  }
}
