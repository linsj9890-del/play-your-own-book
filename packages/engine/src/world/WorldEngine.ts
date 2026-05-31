// ==========================================
// @poyb/engine — WorldEngine
// Core game loop orchestrator
// ==========================================

import type { GameWorld, StateChange, Message } from '@poyb/shared';
import {
  generateId,
  DEFAULT_PLAYER,
  DEFAULT_WORLD,
  DEFAULT_STATS,
} from '@poyb/shared';
import { StateManager } from './StateManager.js';
import { RuleEngine } from './RuleEngine.js';

export interface WorldEngineConfig {
  worldRules: string;
  narrativeStyle: string;
  playerIdentity: string;
  playerGoal: string;
}

export class WorldEngine {
  private _world: GameWorld;
  private stateManager: StateManager;
  private ruleEngine: RuleEngine;
  private _history: Message[] = [];
  private _fullLog = '';

  constructor() {
    this._world = structuredClone(DEFAULT_WORLD);
    this._world.id = generateId('world');
    this.stateManager = new StateManager();
    this.ruleEngine = new RuleEngine();
  }

  // ---- Accessors ----

  get world(): GameWorld {
    return this._world;
  }

  get history(): Message[] {
    return this._history;
  }

  get fullLog(): string {
    return this._fullLog;
  }

  get events() {
    return this.stateManager.getEvents();
  }

  // ---- World Initialization ----

  initialize(config: WorldEngineConfig): void {
    this._world = {
      ...structuredClone(DEFAULT_WORLD),
      id: generateId('world'),
      metadata: {
        title: '',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        turnCount: 0,
      },
      rules: {
        description: config.worldRules,
        narrativeStyle: config.narrativeStyle,
        physicalLaws: this.ruleEngine.derivePhysicalLaws(config.worldRules),
      },
      player: {
        ...structuredClone(DEFAULT_PLAYER),
        identity: config.playerIdentity,
        goal: config.playerGoal,
        stats: { ...DEFAULT_STATS },
      },
      turn: 0,
      phase: 'playing',
    };

    this._history = [];
    this._fullLog = '';
    this.stateManager.reset();
  }

  // ---- Turn Processing ----

  incrementTurn(): void {
    this._world.turn++;
    this._world.metadata.turnCount = this._world.turn;
  }

  validateAction(action: string) {
    return this.ruleEngine.validate(this._world, action);
  }

  applyStateChange(change: StateChange): void {
    this._world = this.stateManager.applyChange(this._world, change);
  }

  // ---- History & Log Management ----

  addToHistory(userMessage: string, aiResponse: string): void {
    this._history.push({ role: 'user', content: userMessage });
    this._history.push({ role: 'assistant', content: aiResponse });
    this._fullLog += `\n[玩家]: ${userMessage}\n[AI]: ${aiResponse}\n`;
  }

  replaceHistory(newHistory: Message[]): void {
    this._history = newHistory;
  }

  appendFullLog(entry: string): void {
    this._fullLog += entry;
  }

  // ---- Snapshot / Restore for Reverse Flow ----

  getStateSnapshotAtEvent(eventId: string): GameWorld | null {
    return this.stateManager.getSnapshotAtEvent(eventId);
  }

  // ---- Serialization ----

  toSaveState() {
    return {
      world: structuredClone(this._world),
      history: [...this._history],
      fullLog: this._fullLog,
    };
  }

  restoreFromSave(world: GameWorld, history: Message[], fullLog: string): void {
    this._world = structuredClone(world);
    this._history = [...history];
    this._fullLog = fullLog;
    this.stateManager.reset(); // Event history is not preserved across save/load in Phase 1
  }
}
