// ==========================================
// @poyb/shared — Default Settings
// ==========================================

import type { CharacterStats, GameWorld, PlayerState, WorldRules } from '../types/index.js';

export const DEFAULT_STATS: CharacterStats = {
  hp: 100,
  sanity: 100,
  energy: 100,
  custom: {},
};

export const DEFAULT_PLAYER: PlayerState = {
  identity: '',
  goal: '',
  stats: { ...DEFAULT_STATS },
  traits: [],
  inventory: [],
  relationships: {},
};

export const DEFAULT_RULES: WorldRules = {
  description: '',
  narrativeStyle: '',
  physicalLaws: [],
};

export const DEFAULT_WORLD: GameWorld = {
  id: '',
  metadata: {
    title: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    turnCount: 0,
  },
  rules: { ...DEFAULT_RULES },
  player: { ...DEFAULT_PLAYER },
  locations: [],
  flags: {},
  timeline: [],
  turn: 0,
  phase: 'setup',
  mood: 'peaceful',
};

export const DEFAULT_IDLE_MINUTES = 3;
export const MAX_HISTORY_LENGTH = 50;
export const COMPRESSION_THRESHOLD = 24;
export const COMPRESSION_KEEP_RECENT = 8;
export const MAX_TIMELINE_ITEMS = 30;
