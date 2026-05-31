// ==========================================
// @poyb/shared — Core type definitions
// ==========================================

// ---- AI Provider Types ----

export type ProviderId = 'deepseek' | 'zhipu' | 'moonshot' | 'qwen' | 'doubao' | 'xiaomi' | 'openai';

export interface ModelInfo {
  id: string;
  name: string;
}

/** Single-provider config: one API key → text + image + TTS */
export interface ProviderConfig {
  id: ProviderId;
  name: string;
  textEndpoint: string;
  textModels: ModelInfo[];
  imageEndpoint?: string;    // undefined = not supported
  imageModels?: ModelInfo[];
  ttsEndpoint?: string;      // undefined = not supported
  ttsModels?: ModelInfo[];
}

export interface ProviderCredentials {
  provider: ProviderId;
  model: string;
  apiKey: string;
  proxyUrl?: string;
}

// ---- World State Types ----

export interface CharacterStats {
  hp: number;
  sanity: number;
  energy: number;
  custom: Record<string, number>;
}

export interface InventoryItem {
  id: string;
  name: string;
  description: string;
  quantity: number;
  properties: Record<string, unknown>;
}

export interface Location {
  id: string;
  name: string;
  description: string;
  coordinates?: { x: number; y: number };
  connectedTo: string[];
  discoveredAt: number;
  tags: string[];
}

export interface TimelineEntry {
  turn: number;
  timestamp: number;
  event: string;
  category: 'player_action' | 'npc_action' | 'world_event' | 'state_change';
  causalNodeId?: string;
}

export interface PlayerState {
  identity: string;
  goal: string;
  stats: CharacterStats;
  traits: string[];
  inventory: InventoryItem[];
  relationships: Record<string, number>;
}

export interface WorldRules {
  description: string;
  narrativeStyle: string;
  physicalLaws: string[];
  modifierTable?: Record<string, number>;
}

export interface WorldMetadata {
  title: string;
  createdAt: number;
  updatedAt: number;
  turnCount: number;
}

export interface GameWorld {
  id: string;
  metadata: WorldMetadata;
  rules: WorldRules;
  player: PlayerState;
  locations: Location[];
  flags: Record<string, unknown>;
  timeline: TimelineEntry[];
  turn: number;
  phase: 'setup' | 'playing' | 'paused' | 'ended';
  mood: string;
}

// ---- State Change Types (from AI [STATE] output) ----

export interface StateChange {
  stats?: Partial<Record<keyof CharacterStats, number>>;
  traits?: string[];
  inventory?: string[];
  flags?: Record<string, unknown>;
  locations?: { name: string; desc: string }[];
  timeline?: { event: string };
  mood?: string;
}

// ---- Narrative Types ----

export interface Message {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  model: string;
  messages: Message[];
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export interface ChatResponse {
  content: string;
  finishReason?: 'stop' | 'length' | 'error';
  usage?: {
    promptTokens: number;
    completionTokens: number;
  };
}

export interface StreamChunk {
  delta: string;
  finishReason?: 'stop' | 'length' | 'error';
}

// ---- Causal Graph Types ----

export type CausalNodeType =
  | 'player_action'
  | 'player_decision'
  | 'npc_action'
  | 'world_event'
  | 'state_change'
  | 'environmental'
  | 'reverse_flow';

export type CausalRelationship = 'causes' | 'enables' | 'prevents' | 'modifies' | 'triggers';

export interface CausalNode {
  id: string;
  turn: number;
  type: CausalNodeType;
  label: string;
  description: string;
  category?: string;
  importance: number;
  position?: { x: number; y: number };
}

export interface CausalEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relationship: CausalRelationship;
  strength: number;
  description: string;
  turnCreated: number;
}

export interface CausalGraph {
  nodes: Map<string, CausalNode>;
  edges: Map<string, CausalEdge>;
  metadata: {
    totalNodes: number;
    totalEdges: number;
    lastUpdated: number;
    turnRange: { start: number; end: number };
  };
}

export interface CausalDelta {
  nodes: { id: string; label: string; type: CausalNodeType }[];
  edges: { source: string; target: string; relationship: CausalRelationship; strength: number }[];
}

// ---- NPC Types ----

export interface PersonalityProfile {
  openness: number;
  conscientiousness: number;
  extraversion: number;
  agreeableness: number;
  neuroticism: number;
  speechPattern: string;
  motivations: string[];
  fears: string[];
}

export interface TimeSlot {
  start: string;   // "06:00"
  end: string;     // "08:00"
  activity: string;
  location: string;
}

export interface NPCAgent {
  id: string;
  name: string;
  role: string;
  personality: PersonalityProfile;
  schedule: TimeSlot[];
  currentActivity: string;
  currentLocation: string;
  memory: NPCConversationMemory;
  traits: string[];
  flags: Record<string, unknown>;
  relationshipToPlayer: number;
  lastAutonomousTurn: number;
}

export interface NPCConversationMemory {
  playerInteractions: { turn: number; summary: string }[];
  worldObservations: string[];
  knowledgeState: Record<string, boolean>;
}

export interface NPCDelta {
  npcId: string;
  activity: string;
  location: string;
  mood: string;
  newKnowledge: string[];
}

// ---- Novel Types ----

export interface Chapter {
  number: number;
  title: string;
  content: string;
  summary: string;
  startTurn: number;
  endTurn: number;
  keyEvents: string[];
}

export interface NovelState {
  chapters: Chapter[];
  currentChapterDraft: string;
  title: string;
  totalWordCount: number;
}

// ---- Map Types ----

export interface MapTile {
  terrain: string;
  discovered: boolean;
  locationId?: string;
  features: string[];
}

export interface MapState {
  tiles: MapTile[][];
  width: number;
  height: number;
  discoveredRegion: string[];  // Array of "x,y" keys for JSON serialization
  playerPosition: { x: number; y: number };
  locationMarkers: { id: string; name: string; position: { x: number; y: number }; icon: string; discovered: boolean }[];
}

export interface MapDelta {
  reveals: { locationId: string; tileX: number; tileY: number; terrain: string }[];
  connections: { from: string; to: string }[];
}

// ---- Parsed Narrative Output ----

export interface ParsedNarrativeOutput {
  narrative: string | null;
  state: StateChange | null;
  novel: string | null;
  causal: CausalDelta | null;
  npcUpdates: NPCDelta[] | null;
  mapReveal: MapDelta | null;
  mood: string | null;
  rawText: string;
}

// ---- Persistence Types ----

export interface SaveDataV1 {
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
  novel: {
    chapters: Chapter[];
    currentChapterDraft: string;
  };
  causalGraph: {
    nodes: CausalNode[];
    edges: CausalEdge[];
  };
  map: MapState;
  ui: {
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

export interface WorldLegacyV1 {
  formatVersion: string;
  type: 'world_legacy';
  seed: {
    worldRules: string;
    narrativeStyle: string;
    playerIdentity: string;
    playerGoal: string;
  };
  story: {
    title: string;
    chapters: Chapter[];
    causalGraphSummary: {
      nodeCount: number;
      keyEvents: { turn: number; label: string }[];
    };
  };
  map: MapState;
  futureTimeline?: TimelineEntry[];
  author: {
    name?: string;
    completedAt: number;
    turnCount: number;
  };
}

// ---- World Branch (for 逆流 / Reverse Flow) ----

export interface WorldBranch {
  branchId: string;
  divergencePoint: string;
  originalTimeline: TimelineEntry[];
  worldState: GameWorld;
}

// ---- Audio Types ----

export type AudioMood = 'peaceful' | 'tense' | 'dark' | 'crisis' | 'epic' | 'grand';

export interface AudioConfig {
  enabled: boolean;
  volume: number;
  currentMood: AudioMood;
}

// ---- Error Types ----

export class AIProviderError extends Error {
  constructor(
    message: string,
    public providerId: string,
    public statusCode?: number,
  ) {
    super(message);
    this.name = 'AIProviderError';
  }
}

export class StateParseError extends Error {
  constructor(
    message: string,
    public rawContent: string,
  ) {
    super(message);
    this.name = 'StateParseError';
  }
}

export class SaveLoadError extends Error {
  constructor(
    message: string,
    public operation: 'save' | 'load',
  ) {
    super(message);
    this.name = 'SaveLoadError';
  }
}
