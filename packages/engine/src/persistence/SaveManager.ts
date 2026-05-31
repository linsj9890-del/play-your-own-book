// ==========================================
// @poyb/engine — SaveManager
// Serialize/deserialize world state
// ==========================================

import type { GameWorld, Message, Chapter, CausalNode, CausalEdge } from '@poyb/shared';
import type { MapState } from '@poyb/shared';
import { SaveLoadError } from '@poyb/shared';

export interface SaveData {
  formatVersion: string;
  schemaVersion: number;
  metadata: {
    title: string;
    createdAt: number;
    savedAt: number;
    turnCount: number;
    playDuration: number;
  };
  world: GameWorld;
  history: Message[];
  novel?: {
    chapters: Chapter[];
    currentChapterDraft: string;
  };
  causalGraph?: {
    nodes: CausalNode[];
    edges: CausalEdge[];
  };
  map?: MapState;
  ui?: {
    streamHTML?: string;
    activeView: string;
    sidebarOpen: boolean;
  };
  providerSettings: {
    provider: string;
    model: string;
    proxyUrl: string;
  };
}

export class SaveManager {
  private static CURRENT_FORMAT = '1.0.0';
  private static CURRENT_SCHEMA = 1;

  /**
   * Create a save data object from the current game state.
   */
  static createSave(
    world: GameWorld,
    history: Message[],
    providerSettings: { provider: string; model: string; proxyUrl: string },
    options?: {
      chapters?: Chapter[];
      currentChapterDraft?: string;
      causalNodes?: CausalNode[];
      causalEdges?: CausalEdge[];
      map?: MapState;
      streamHTML?: string;
    },
  ): SaveData {
    return {
      formatVersion: this.CURRENT_FORMAT,
      schemaVersion: this.CURRENT_SCHEMA,
      metadata: {
        title: world.metadata.title || '未命名世界',
        createdAt: world.metadata.createdAt,
        savedAt: Date.now(),
        turnCount: world.turn,
        playDuration: Date.now() - world.metadata.createdAt,
      },
      world: structuredClone(world),
      history: structuredClone(history),
      novel: options?.chapters
        ? { chapters: options.chapters, currentChapterDraft: options.currentChapterDraft ?? '' }
        : undefined,
      causalGraph: options?.causalNodes
        ? { nodes: options.causalNodes, edges: options.causalEdges ?? [] }
        : undefined,
      map: options?.map,
      ui: {
        streamHTML: options?.streamHTML,
        activeView: 'game',
        sidebarOpen: true,
      },
      providerSettings: { ...providerSettings },
    };
  }

  /**
   * Serialize to JSON string.
   */
  static serialize(save: SaveData): string {
    // Need to convert Map to serializable format
    const serializable = JSON.parse(JSON.stringify(save));
    return JSON.stringify(serializable, null, 2);
  }

  /**
   * Deserialize from JSON string with validation.
   */
  static deserialize(json: string): SaveData {
    let data: unknown;
    try {
      data = JSON.parse(json);
    } catch {
      throw new SaveLoadError('存档文件格式无效', 'load');
    }

    const save = data as SaveData;

    if (!save.formatVersion || !save.world) {
      // Try legacy format from demo
      return this.migrateLegacy(save as Record<string, unknown>);
    }

    return save;
  }

  /**
   * Migrate from old demo save formats to the new format.
   */
  private static migrateLegacy(data: Record<string, unknown>): SaveData {
    // Demo v8.0 format: { version: "8.0", world: { rules, style, player, ... }, history: [...], fullLog: "..." }
    if (data.world && typeof data.world === 'object') {
      const oldWorld = data.world as Record<string, unknown>;

      // Convert old WORLD structure to new GameWorld structure
      const convertedWorld: GameWorld = {
        id: (oldWorld.id as string) || 'restored',
        metadata: {
          title: (oldWorld.player as any)?.identity || '恢复的世界',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          turnCount: (oldWorld.turn as number) || 0,
        },
        rules: {
          // Old format: world.rules is a string. New format: world.rules.description
          description: typeof oldWorld.rules === 'string'
            ? oldWorld.rules
            : ((oldWorld.rules as any)?.description || ''),
          narrativeStyle: typeof oldWorld.style === 'string'
            ? oldWorld.style
            : ((oldWorld.rules as any)?.narrativeStyle || ''),
          physicalLaws: [],
        },
        player: {
          identity: (oldWorld.player as any)?.identity || '',
          goal: (oldWorld.player as any)?.goal || '',
          stats: (oldWorld.player as any)?.stats || { hp: 100, sanity: 100, energy: 100, custom: {} },
          traits: (oldWorld.player as any)?.traits || [],
          inventory: ((oldWorld.player as any)?.inventory || []).map((item: any) =>
            typeof item === 'string'
              ? { id: item, name: item, description: '', quantity: 1, properties: {} }
              : item,
          ),
          relationships: (oldWorld.player as any)?.relationships || {},
        },
        locations: (oldWorld.locations as any[]) || [],
        flags: (oldWorld.flags as Record<string, unknown>) || {},
        timeline: (oldWorld.timeline as any[]) || [],
        turn: (oldWorld.turn as number) || 0,
        phase: 'playing',
        mood: (oldWorld.mood as string) || 'peaceful',
      };

      return {
        formatVersion: '1.0.0',
        schemaVersion: 1,
        metadata: {
          title: convertedWorld.player.identity || '恢复的世界',
          createdAt: Date.now(),
          savedAt: Date.now(),
          turnCount: convertedWorld.turn,
          playDuration: 0,
        },
        world: convertedWorld,
        history: (data.history as Message[]) || [],
        providerSettings: {
          provider: '',
          model: '',
          proxyUrl: '',
        },
      };
    }

    // Demo v7.x format: { worldRules: "...", persona: "...", style: "..." }
    if (data.worldRules) {
      const worldRules = (data.worldRules as string) || '';
      const persona = (data.persona as string) || '';
      const identity = persona.replace(/^身份：/, '').replace(/ \| 执念.*/, '');
      const goalMatch = persona.match(/执念\/目标：(.+)/);
      const goal = goalMatch ? goalMatch[1] : '';
      const style = (data.style as string) || '未知';

      return {
        formatVersion: '1.0.0',
        schemaVersion: 1,
        metadata: {
          title: '恢复的世界',
          createdAt: Date.now(),
          savedAt: Date.now(),
          turnCount: 0,
          playDuration: 0,
        },
        world: {
          id: 'restored',
          metadata: { title: '恢复的世界', createdAt: Date.now(), updatedAt: Date.now(), turnCount: 0 },
          rules: { description: worldRules, narrativeStyle: style, physicalLaws: [] },
          player: {
            identity,
            goal,
            stats: { hp: 100, sanity: 100, energy: 100, custom: {} },
            traits: [],
            inventory: [],
            relationships: {},
          },
          locations: [],
          flags: {},
          timeline: [],
          turn: 0,
          phase: 'playing',
          mood: 'peaceful',
        },
        history: (data.history as Message[]) || [],
        providerSettings: { provider: '', model: '', proxyUrl: '' },
      };
    }

    throw new SaveLoadError('存档格式不兼容，无法恢复', 'load');
  }

  /**
   * Download a save file in the browser.
   */
  static download(save: SaveData, filename?: string): void {
    const json = this.serialize(save);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || `WorldSave_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }
}
