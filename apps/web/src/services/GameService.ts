// ==========================================
// @poyb/web — Game Service
// Orchestrates game loop between engine and UI stores
// ==========================================

import { WorldEngine, OutputParser, MemoryManager, NovelCompiler, CausalGraphEngine, NPCAutonomyEngine, MapEngine, ButterflyEffect } from '@poyb/engine';
import type { WorldBranch } from '@poyb/engine';
import type { GameWorld, StateChange, ParsedNarrativeOutput } from '@poyb/shared';
import { cleanDisplayText } from '@poyb/shared';
import { useWorldStore } from '../stores/worldStore.js';
import { useNovelStore } from '../stores/novelStore.js';
import { useCausalStore } from '../stores/causalStore.js';
import { useMapStore } from '../stores/mapStore.js';
import { useSettingsStore } from '../stores/settingsStore.js';
import { getAIAdapter, generateImage } from './AIService.js';

export class GameService {
  private engine: WorldEngine;
  private memoryManager: MemoryManager;
  private novelCompiler: NovelCompiler;
  private causalEngine: CausalGraphEngine;
  private npcEngine: NPCAutonomyEngine;
  private mapEngine: MapEngine;
  private butterflyEngine: ButterflyEffect;
  private memory = '';
  private reverseFlowEnabled = false;

  constructor() {
    this.engine = new WorldEngine();
    this.memoryManager = new MemoryManager();
    this.novelCompiler = new NovelCompiler();
    this.causalEngine = new CausalGraphEngine();
    this.npcEngine = new NPCAutonomyEngine();
    this.mapEngine = new MapEngine();
    this.butterflyEngine = new ButterflyEffect();
  }

  get world(): GameWorld {
    return this.engine.world;
  }

  get history() {
    return this.engine.history;
  }

  get novel() {
    return this.novelCompiler.novel;
  }

  get causal() {
    return this.causalEngine.state;
  }

  get npcs(): NPCAutonomyEngine {
    return this.npcEngine;
  }

  get map(): MapEngine {
    return this.mapEngine;
  }

  get butterfly(): ButterflyEffect {
    return this.butterflyEngine;
  }

  get isReverseFlowEnabled(): boolean {
    return this.reverseFlowEnabled;
  }

  toggleReverseFlow(): boolean {
    this.reverseFlowEnabled = !this.reverseFlowEnabled;
    return this.reverseFlowEnabled;
  }

  /** Initialize a new world. */
  initialize(rules: string, style: string, identity: string, goal: string): void {
    this.engine.initialize({
      worldRules: rules,
      narrativeStyle: style,
      playerIdentity: identity,
      playerGoal: goal,
    });
    this.memoryManager.reset();
    this.novelCompiler.reset();
    this.causalEngine.reset();
    this.npcEngine.reset();
    this.mapEngine.reset();
    this.lastCausalNodeId = null;
    this.memory = '';

    // Initialize map with procedural terrain based on world rules
    this.mapEngine.initialize(30, 20, rules);

    // Sync to stores
    useWorldStore.getState().setWorld(this.engine.world);
    useWorldStore.getState().setGameActive(true);
    this.syncMapToStore();
  }

  /** Build NPC context string from current world state. */
  private buildNPCContext(): string {
    const playerLocName = this.engine.world.locations[this.engine.world.locations.length - 1]?.name || '初始地点';
    return this.npcEngine.buildNPCContext(playerLocName);
  }

  /** Process the opening scene. Returns the AI response content. */
  async processOpening(onChunk: (delta: string) => Promise<void>): Promise<string> {
    const adapter = getAIAdapter();
    const npcContext = this.buildNPCContext();
    const sysPrompt = adapter.builder.buildOpeningPrompt(this.engine.world, this.memory, npcContext);

    const userMsg = '唤醒';
    const content = await adapter.chatStream(sysPrompt, userMsg, [], {
      onChunk: async (delta) => {
        await onChunk(delta);
      },
    });

    // Parse and apply state
    const parsed = adapter.parser.parse(content);
    if (parsed.state) {
      this.engine.applyStateChange(parsed.state);
    }

    this.engine.addToHistory(userMsg, content);
    this.engine.incrementTurn();

    // Handle multi-channel output
    this.applyParsedOutput(parsed);

    // Generate NPCs via AI based on world context
    await this.generateNPCsFromAI(content);

    // Sync to stores
    this.syncAllStores();

    return content;
  }

  /** Generate NPCs dynamically using AI based on the world context. */
  private async generateNPCsFromAI(openingNarrative: string): Promise<void> {
    try {
      const adapter = getAIAdapter();
      const prompt = `基于以下世界设定和开场叙事，生成3个贴合世界的NPC角色。每个NPC需有：名字（中文，2-5字）、身份/职业、所处地点。地点必须与开场叙事中的场景相关。

世界法则：${this.engine.world.rules.description}
叙事风格：${this.engine.world.rules.narrativeStyle}
主角身份：${this.engine.world.player.identity}
开场叙事：${openingNarrative.slice(0, 300)}

返回JSON数组格式（严格JSON，无markdown标记）：
[{"name":"名字","role":"身份","location":"地点"}]`;

      const raw = await adapter.chat(prompt, '生成NPC');
      let j = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
      j = j.substring(j.indexOf('['), j.lastIndexOf(']') + 1);
      const npcs: Array<{ name: string; role: string; location: string }> = JSON.parse(j);

      for (const npc of npcs.slice(0, 5)) {
        this.npcEngine.registerNPC({
          name: npc.name,
          role: npc.role,
          location: npc.location,
          seed: this.engine.world.rules.description + npc.name,
        });
      }
    } catch (e) {
      console.warn('AI NPC generation failed, using fallback:', e);
      // Fallback: simple NPC based on world rules
      const r = this.engine.world.rules.description;
      this.npcEngine.registerNPC({ name: '神秘旅人', role: '流浪者', location: '初始之地', seed: r });
      this.npcEngine.registerNPC({ name: '镇中长者', role: '智者', location: '中心广场', seed: r + 'elder' });
    }
  }

  /** Process a player action. */
  async processAction(
    action: string,
    isIdle = false,
    onChunk: (delta: string) => Promise<void>,
  ): Promise<string> {
    const store = useWorldStore.getState();
    store.setStreaming(true);

    // Check compression
    if (this.memoryManager.needsCompression(this.engine.history.length)) {
      const { oldMessages, recentMessages } = this.memoryManager.splitHistory(this.engine.history);
      const adapter = getAIAdapter();
      try {
        this.memory = await this.memoryManager.compressHistory(
          oldMessages,
          async (sysPrompt, messages) => {
            return await adapter.chat(sysPrompt, '', messages);
          },
          this.memory,
        );
        this.engine.replaceHistory(recentMessages);
      } catch (e) {
        console.warn('Memory compression failed:', e);
      }
    }

    this.engine.incrementTurn();

    const adapter = getAIAdapter();
    const npcContext = this.buildNPCContext();
    const sysPrompt = adapter.builder.buildWorldPrompt(this.engine.world, this.memory, npcContext);
    const userMsg = isIdle ? adapter.builder.buildIdlePrompt() : action;

    const content = await adapter.chatStream(sysPrompt, userMsg, this.engine.history, {
      onChunk: async (delta) => {
        await onChunk(delta);
      },
    });

    // Parse multi-channel output
    const parsed = adapter.parser.parse(content);

    // Apply state changes
    if (parsed.state) {
      this.engine.applyStateChange(parsed.state);
    }

    // Apply all parsed output channels
    this.applyParsedOutput(parsed);

    // Auto chapter break detection
    const timelineEvent = parsed.state?.timeline?.event;
    if (this.novelCompiler.shouldBreakChapter(this.engine.world.turn, this.engine.world.flags, timelineEvent)) {
      try {
        const adapter2 = getAIAdapter();
        const titlePrompt = this.novelCompiler.buildChapterTitlePrompt();
        const titleRaw = await adapter2.chat(titlePrompt, '生成章节标题');
        const { title, summary } = this.novelCompiler.parseChapterTitle(titleRaw);
        this.novelCompiler.finalizeChapter(title, summary, this.engine.world.turn);
      } catch {
        this.novelCompiler.finalizeChapter(
          `第${(this.novelCompiler.novel.chapters.length || 0) + 1}章`,
          '',
          this.engine.world.turn,
        );
      }
    }

    this.engine.addToHistory(userMsg, content);

    // Sync all stores
    this.syncAllStores();
    store.setStreaming(false);

    return content;
  }

  /** Process an action specifically for idle/timeout auto-triggers. */
  async processIdleAction(onChunk: (delta: string) => Promise<void>): Promise<string> {
    return this.processAction('', true, onChunk);
  }

  /** Generate an epic world summary. */
  async crystallizeWorld(): Promise<string> {
    const adapter = getAIAdapter();
    const worldSummary = `世界法则：${this.engine.world.rules.description}
玩家：${this.engine.world.player.identity}（执念：${this.engine.world.player.goal}）
最终特质：[${this.engine.world.player.traits.join(', ')}]
最终物品：[${this.engine.world.player.inventory.map(i => i.name).join(', ')}]
探索地点：${this.engine.world.locations.map(l => l.name).join('、')}
旅程回合数：${this.engine.world.turn}`;

    const EPIC_PROMPT = `你是一位吟游诗人和史学家。请根据玩家的旅程记录，撰写一篇宏大、优美的【世界总结】（300-500字）。
要求：1.总结地貌法则和世界格局。2.总结主角的传奇抉择与成长。
3.提及主角获得的特质和关键物品。
返回格式：
# 《充满史诗感的世界名字》
(正文叙述...)`;

    return await adapter.chat(EPIC_PROMPT, `世界概览：\n${worldSummary}\n\n历史记录：\n${this.engine.fullLog}`);
  }

  /** Generate a single-field AI roll. */
  async rollField(sysMsg: string): Promise<string> {
    const adapter = getAIAdapter();
    const savedHistory = this.engine.history;
    const savedLog = this.engine.fullLog;

    // Use a clean context
    this.engine.replaceHistory([]);

    const result = await adapter.chat(sysMsg, '生成设定');

    // Restore
    this.engine.replaceHistory(savedHistory);

    return result;
  }

  /** Generate an image for the current scene. */
  async generateSceneImage(lastNarrative: string): Promise<string> {
    const prompt = lastNarrative.replace(/[\[\]]/g, '').trim().slice(0, 200);
    const styleHint = this.engine.world.rules.narrativeStyle.includes('克苏鲁')
      ? 'Lovecraftian horror'
      : this.engine.world.rules.narrativeStyle.includes('赛博')
        ? 'cyberpunk'
        : 'fantasy';
    const fullPrompt = `${prompt}, digital art, ${styleHint}, atmospheric lighting, ultra detailed`;

    return await generateImage(fullPrompt);
  }

  /** Restore from save data. */
  restoreFromSave(world: GameWorld, history: any[], fullLog: string): void {
    this.engine.restoreFromSave(world, history, fullLog);
    useWorldStore.getState().setWorld(this.engine.world);
    useWorldStore.getState().setGameActive(true);
    // Sync map + novel + causal from restored world data
    this.mapEngine.initialize(30, 20, world.rules.description);
    this.syncMapToStore();
    this.syncNovelToStore();
    this.syncCausalToStore();
  }

  /** Get save-ready data. */
  getSaveData() {
    const settings = useSettingsStore.getState();
    return {
      world: this.engine.world,
      history: this.engine.history,
      fullLog: this.engine.fullLog,
      providerSettings: settings.getSafeConfig(),
    };
  }

  /** Apply all parsed output channels (novel, causal, npc, map). */
  private applyParsedOutput(parsed: ParsedNarrativeOutput): void {
    const turn = this.engine.world.turn;

    if (parsed.novel) {
      this.novelCompiler.appendNovelChunk(parsed.novel, turn);
    }
    if (parsed.causal) {
      this.causalEngine.applyDelta(parsed.causal, turn);
    }
    if (parsed.npcUpdates) {
      this.npcEngine.applyDeltas(parsed.npcUpdates, turn);
    }
    if (parsed.mapReveal) {
      this.mapEngine.applyDelta(parsed.mapReveal);
    }

    // Auto-generate causal nodes from state changes (doesn't depend on AI output)
    this.autoGenerateCausalNodes(parsed, turn);

    // Auto-generate novel chunk if AI didn't output [NOVEL]
    if (!parsed.novel && parsed.narrative) {
      this.autoGenerateNovelChunk(parsed.narrative, turn);
    }

    // Sync locations to map markers
    this.syncLocationsToMap();
  }

  /** Auto-generate novel chunk from narrative when AI doesn't provide [NOVEL]. */
  private autoGenerateNovelChunk(narrative: string, turn: number): void {
    const cleaned = narrative
      .replace(/\[STATE\]\s*\{[\s\S]*?\}/g, '')
      .replace(/\[MOOD:[^\]]+\]/gi, '')
      .replace(/\[CAUSAL\]\s*\{[\s\S]*?\}/g, '')
      .replace(/\[NPC\]\s*\{[\s\S]*?\}/g, '')
      .replace(/\[MAP\]\s*\{[\s\S]*?\}/g, '')
      .trim();
    if (cleaned.length < 20) return;
    const protag = this.engine.world.player.identity || '主角';
    const novelized = cleaned.replace(/你/gi, protag).replace(/你们/gi, protag + '们');
    this.novelCompiler.appendNovelChunk(novelized, turn);
  }

  /** Auto-add map markers when new locations are discovered. */
  private syncLocationsToMap(): void {
    const { x: px, y: py } = this.mapEngine.map.playerPosition;
    let offset = 0;
    for (const loc of this.engine.world.locations) {
      if (!this.mapEngine.map.locationMarkers.find(m => m.name === loc.name)) {
        this.mapEngine.addLocationMarker(
          loc.id || loc.name,
          loc.name,
          px + (offset % 5) - 2,
          py + Math.floor(offset / 5) + 1,
          '📍',
        );
        offset++;
      }
    }
  }

  private lastCausalNodeId: string | null = null;

  /** Auto-generate causal graph nodes from player actions + state changes. */
  private autoGenerateCausalNodes(parsed: ParsedNarrativeOutput, turn: number): void {
    if (!parsed.state) return;

    const state = parsed.state;
    const hasAIOutput = parsed.causal !== null;
    if (hasAIOutput) return; // AI already provided causal data, don't duplicate

    const nodes: Array<{ id: string; label: string; type: 'player_action' | 'world_event' | 'state_change' }> = [];
    const edges: Array<{ source: string; target: string; relationship: 'causes' | 'modifies'; strength: number }> = [];

    // Node for this turn
    const turnNodeId = `auto_t${turn}`;
    nodes.push({ id: turnNodeId, label: `回合 ${turn}`, type: 'player_action' });

    // Link to previous turn
    if (this.lastCausalNodeId) {
      edges.push({ source: this.lastCausalNodeId, target: turnNodeId, relationship: 'causes', strength: 0.6 });
    }

    // State change nodes
    if (state.stats) {
      for (const [key, val] of Object.entries(state.stats)) {
        if (val !== undefined && val !== 0) {
          const sid = `auto_t${turn}_stat_${key}`;
          const direction = val > 0 ? '+' : '';
          nodes.push({ id: sid, label: `${key} ${direction}${val}`, type: 'state_change' });
          edges.push({ source: turnNodeId, target: sid, relationship: 'modifies', strength: 0.8 });
        }
      }
    }

    if (state.traits?.length) {
      const sid = `auto_t${turn}_trait`;
      nodes.push({ id: sid, label: `获得特质`, type: 'state_change' });
      edges.push({ source: turnNodeId, target: sid, relationship: 'causes', strength: 0.7 });
    }

    if (state.flags && Object.keys(state.flags).length > 0) {
      const sid = `auto_t${turn}_flag`;
      nodes.push({ id: sid, label: `世界标记变更`, type: 'state_change' });
      edges.push({ source: turnNodeId, target: sid, relationship: 'causes', strength: 0.7 });
    }

    if (state.locations?.length) {
      for (const loc of state.locations) {
        const sid = `auto_t${turn}_loc_${loc.name}`;
        nodes.push({ id: sid, label: `发现 ${loc.name}`, type: 'world_event' });
        edges.push({ source: turnNodeId, target: sid, relationship: 'causes', strength: 0.9 });
      }
    }

    // Always create at least the turn node + link to previous
    this.causalEngine.applyDelta({ nodes, edges }, turn);
    this.lastCausalNodeId = turnNodeId;
  }

  /** Sync all engine states to React stores. */
  private syncAllStores(): void {
    useWorldStore.getState().setWorld(this.engine.world);
    this.syncNovelToStore();
    this.syncCausalToStore();
    this.syncMapToStore();
  }

  /** Sync novel compiler state → React store. */
  private syncNovelToStore(): void {
    useNovelStore.getState().syncFromEngine(this.novelCompiler.novel);
  }

  /** Sync map state → React store. */
  private syncMapToStore(): void {
    useMapStore.getState().setMap(this.mapEngine.map);
  }

  /** Sync causal graph state → React store. */
  private syncCausalToStore(): void {
    const g = this.causalEngine.state;
    useCausalStore.getState().setNodes(Array.from(g.nodes.values()));
    useCausalStore.getState().setEdges(Array.from(g.edges.values()));
  }

  /** Manually trigger a chapter break (e.g., player presses "end chapter" button). */
  async triggerChapterBreak(): Promise<void> {
    try {
      const adapter = getAIAdapter();
      const titlePrompt = this.novelCompiler.buildChapterTitlePrompt();
      const titleRaw = await adapter.chat(titlePrompt, '生成章节标题');
      const { title, summary } = this.novelCompiler.parseChapterTitle(titleRaw);
      this.novelCompiler.finalizeChapter(title, summary, this.engine.world.turn);
    } catch {
      this.novelCompiler.finalizeChapter(
        `第${(this.novelCompiler.novel.chapters.length || 0) + 1}章`,
        '',
        this.engine.world.turn,
      );
    }
    this.syncNovelToStore();
  }

  /** Export compiled novel as HTML. */
  exportNovelHTML(): string {
    return this.novelCompiler.compileNovelHTML(
      this.engine.world.metadata.title || '未命名之书',
    );
  }

  // ============= Reverse Flow Methods =============

  /** Create a branch at the current point for reverse flow exploration. */
  createReverseFlowBranch(label: string): WorldBranch {
    const branch = this.butterflyEngine.createBranch(
      label,
      this.butterflyEngine.activeBranch?.branchId || null,
      this.engine.world.turn,
      structuredClone(this.engine.world),
    );
    return branch;
  }

  /** Switch to a different world line branch. */
  switchBranch(branchId: string): WorldBranch | undefined {
    const branch = this.butterflyEngine.switchBranch(branchId);
    if (branch?.worldState) {
      this.engine.restoreFromSave(branch.worldState, [], '');
      this.syncAllStores();
    }
    return branch;
  }

  /** Rewind to a specific branch & turn. */
  rewindToBranch(branchId: string): WorldBranch | undefined {
    return this.switchBranch(branchId);
  }

  /** Build the "what-if" prompt for AI when exploring alternate choices. */
  buildReverseFlowPrompt(originalAction: string, alternativeAction: string): string {
    return this.butterflyEngine.buildWhatIfPrompt(originalAction, alternativeAction);
  }

  reset(): void {
    this.engine = new WorldEngine();
    this.memoryManager = new MemoryManager();
    this.novelCompiler = new NovelCompiler();
    this.causalEngine = new CausalGraphEngine();
    this.npcEngine = new NPCAutonomyEngine();
    this.mapEngine = new MapEngine();
    this.butterflyEngine = new ButterflyEffect();
    this.reverseFlowEnabled = false;
    this.lastCausalNodeId = null;
    this.memory = '';
    useWorldStore.getState().reset();
    useNovelStore.getState().reset();
    useCausalStore.getState().reset();
    useMapStore.getState().reset();
  }
}

// Singleton
let _gameService: GameService | null = null;

export function getGameService(): GameService {
  if (!_gameService) _gameService = new GameService();
  return _gameService;
}

export function resetGameService(): void {
  _gameService?.reset();
  _gameService = null;
}
