// ==========================================
// @poyb/engine — NPCAutonomyEngine (Phase 3)
// Manages NPC autonomous behaviors with schedules & AI-driven activity
// ==========================================

import type { NPCAgent, NPCDelta, PersonalityProfile, TimeSlot } from '@poyb/shared';
import { generateId } from '@poyb/shared';

export class NPCAutonomyEngine {
  private npcs: Map<string, NPCAgent> = new Map();

  // Personality trait pool for procedural generation
  private static SPEECH_PATTERNS = [
    '沉默寡言', '热情洋溢', '阴阳怪气', '文绉绉', '粗鲁直率',
    '神秘莫测', '胆小怯懦', '傲慢自负', '温柔体贴', '疯疯癫癫',
  ];

  private static MOTIVATIONS = [
    '生存', '权力', '知识', '财富', '复仇', '保护所爱', '自由',
    '荣耀', '信仰', '好奇', '赎罪', '归属',
  ];

  private static FEARS = [
    '死亡', '背叛', '黑暗', '孤独', '失败', '失去控制',
    '未知', '深海', '火焰', '疾病', '被遗忘', '真相',
  ];

  get allNPCs(): NPCAgent[] {
    return Array.from(this.npcs.values());
  }

  // ============= NPC Generation =============

  /** Generate a random personality profile. */
  static generatePersonality(seed?: string): PersonalityProfile {
    const pick = <T>(arr: T[], idx: number): T => arr[idx % arr.length]!;
    const hash = seed ? seed.split('').reduce((a, c) => a + c.charCodeAt(0), 0) : Date.now();

    return {
      openness: 0.3 + (hash % 70) / 100,
      conscientiousness: 0.3 + ((hash * 3) % 70) / 100,
      extraversion: 0.3 + ((hash * 7) % 70) / 100,
      agreeableness: 0.3 + ((hash * 11) % 70) / 100,
      neuroticism: 0.3 + ((hash * 13) % 70) / 100,
      speechPattern: pick(NPCAutonomyEngine.SPEECH_PATTERNS, hash % 10),
      motivations: [
        pick(NPCAutonomyEngine.MOTIVATIONS, hash % 12),
        pick(NPCAutonomyEngine.MOTIVATIONS, (hash * 17) % 12),
      ],
      fears: [
        pick(NPCAutonomyEngine.FEARS, (hash * 19) % 12),
        pick(NPCAutonomyEngine.FEARS, (hash * 23) % 12),
      ],
    };
  }

  /** Generate a basic daily schedule for an NPC based on their role. */
  static generateSchedule(role: string, locations: string[]): TimeSlot[] {
    const defaultLoc = locations[0] || '未知地点';
    const schedule: TimeSlot[] = [];

    switch (role.toLowerCase()) {
      case '守卫':
      case 'guard':
        schedule.push(
          { start: '06:00', end: '12:00', activity: '巡逻', location: locations[1] || defaultLoc },
          { start: '12:00', end: '13:00', activity: '用餐休息', location: defaultLoc },
          { start: '13:00', end: '18:00', activity: '站岗', location: locations[2] || defaultLoc },
          { start: '18:00', end: '06:00', activity: '休息', location: defaultLoc },
        );
        break;
      case '商人':
      case 'merchant':
        schedule.push(
          { start: '08:00', end: '18:00', activity: '经营店铺', location: defaultLoc },
          { start: '18:00', end: '08:00', activity: '休息', location: locations[1] || defaultLoc },
        );
        break;
      default:
        schedule.push(
          { start: '08:00', end: '18:00', activity: '日常工作', location: defaultLoc },
          { start: '18:00', end: '08:00', activity: '休息', location: defaultLoc },
        );
    }

    return schedule;
  }

  /** Register a new NPC with full personality generation. */
  registerNPC(opts: {
    name: string;
    role: string;
    location: string;
    knownLocations?: string[];
    seed?: string;
  }): NPCAgent {
    const id = generateId('npc');
    const personality = NPCAutonomyEngine.generatePersonality(opts.seed || opts.name);
    const schedule = NPCAutonomyEngine.generateSchedule(
      opts.role,
      opts.knownLocations || [opts.location],
    );

    const npc: NPCAgent = {
      id,
      name: opts.name,
      role: opts.role,
      personality,
      schedule,
      currentActivity: schedule[0]?.activity || '无所事事',
      currentLocation: opts.location,
      memory: { playerInteractions: [], worldObservations: [], knowledgeState: {} },
      traits: [],
      flags: {},
      relationshipToPlayer: 0,
      lastAutonomousTurn: 0,
    };

    this.npcs.set(id, npc);
    return npc;
  }

  // ============= NPC Updates =============

  /** Apply NPC deltas from [NPC] AI output. */
  applyDeltas(deltas: NPCDelta[], turn: number): void {
    for (const delta of deltas) {
      const npc = this.npcs.get(delta.npcId);
      if (!npc) continue;

      npc.currentActivity = delta.activity || npc.currentActivity;
      npc.currentLocation = delta.location || npc.currentLocation;
      npc.lastAutonomousTurn = turn;

      for (const knowledge of delta.newKnowledge || []) {
        if (!npc.memory.worldObservations.includes(knowledge)) {
          npc.memory.worldObservations.push(knowledge);
          if (npc.memory.worldObservations.length > 50) {
            npc.memory.worldObservations = npc.memory.worldObservations.slice(-50);
          }
        }
      }

      // Update knowledge state
      if (delta.newKnowledge) {
        for (const k of delta.newKnowledge) {
          npc.memory.knowledgeState[k] = true;
        }
      }
    }
  }

  // ============= Queries =============

  /** Get NPCs in a given location. */
  getNPCsAtLocation(locationId: string): NPCAgent[] {
    return this.allNPCs.filter((n) => n.currentLocation === locationId);
  }

  /** Get NPCs near the player (same location or adjacent). */
  getNPCsNearPlayer(playerLocation: string, adjacentLocations: string[]): NPCAgent[] {
    const relevant = [playerLocation, ...adjacentLocations];
    return this.allNPCs.filter((n) => relevant.includes(n.currentLocation));
  }

  /** Get NPCs that haven't been updated recently (for autonomy tick). */
  getStaleNPCs(currentTurn: number, maxTurnsStale = 5): NPCAgent[] {
    return this.allNPCs.filter((n) => currentTurn - n.lastAutonomousTurn >= maxTurnsStale);
  }

  /** Get NPC by ID. */
  getNPC(id: string): NPCAgent | undefined {
    return this.npcs.get(id);
  }

  // ============= Build NPC Context for AI Prompt =============

  /** Generate a concise NPC context block for the AI system prompt. */
  buildNPCContext(playerLocation: string): string {
    const nearby = this.getNPCsAtLocation(playerLocation);

    if (nearby.length === 0) {
      return '当前地点没有其他角色。';
    }

    return nearby
      .map(
        (n) =>
          `- ${n.name}（${n.role}）：${n.personality.speechPattern}，正在${n.currentActivity}。` +
          `对玩家态度：${n.relationshipToPlayer > 30 ? '友好' : n.relationshipToPlayer < -30 ? '敌意' : '中立'}。`,
      )
      .join('\n');
  }

  /** Build the [NPC] output instruction for the system prompt. */
  static NPC_OUTPUT_INSTRUCTION = `
6. 如果当前场景中有 NPC 受到玩家行动影响，请在回复末尾附加 [NPC] JSON 描述 NPC 的状态变化：
   [NPC]{"updates":[{"npcId":"npc_xxx","activity":"新活动描述","location":"地点","mood":"情绪","newKnowledge":["新获知的信息"]}]}
   仅包含实际发生变化的 NPC。`;

  // ============= NPC Interaction =============

  /** Record a player-NPC interaction. */
  recordInteraction(npcId: string, turn: number, summary: string): void {
    const npc = this.npcs.get(npcId);
    if (!npc) return;

    npc.memory.playerInteractions.push({ turn, summary });
    if (npc.memory.playerInteractions.length > 30) {
      npc.memory.playerInteractions = npc.memory.playerInteractions.slice(-30);
    }
    npc.lastAutonomousTurn = turn;
  }

  /** Modify relationship value between an NPC and the player. */
  modifyRelationship(npcId: string, delta: number): void {
    const npc = this.npcs.get(npcId);
    if (!npc) return;
    npc.relationshipToPlayer = Math.max(-100, Math.min(100, npc.relationshipToPlayer + delta));
  }

  // ============= Serialization =============

  reset(): void {
    this.npcs.clear();
  }

  toJSON(): NPCAgent[] {
    return this.allNPCs;
  }

  fromJSON(npcs: NPCAgent[]): void {
    this.npcs.clear();
    for (const npc of npcs) {
      this.npcs.set(npc.id, npc);
    }
  }
}
