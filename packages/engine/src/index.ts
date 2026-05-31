// ==========================================
// @poyb/engine — Package Entry Point
// ==========================================

// World Engine
export { WorldEngine } from './world/WorldEngine.js';
export type { WorldEngineConfig } from './world/WorldEngine.js';
export { StateManager } from './world/StateManager.js';
export type { StateEvent } from './world/StateManager.js';
export { RuleEngine } from './world/RuleEngine.js';
export type { RuleValidation } from './world/RuleEngine.js';

// Narrative
export { AIAdapter } from './narrative/AIAdapter.js';
export type { AIAdapterConfig, AIStreamCallbacks } from './narrative/AIAdapter.js';
export { OutputParser } from './narrative/OutputParser.js';
export { PromptBuilder } from './narrative/PromptBuilder.js';
export {
  getProvider,
  listProviders,
  BaseProvider,
  DeepSeekProvider,
  ZhipuProvider,
  MoonshotProvider,
  QwenProvider,
  DoubaoProvider,
  XiaomiProvider,
  OpenAIProvider,
} from './narrative/providers/index.js';
export type { IAIProvider } from './narrative/providers/BaseProvider.js';

// Memory
export { MemoryManager } from './memory/MemoryManager.js';
export type { MemoryManagerConfig } from './memory/MemoryManager.js';

// Persistence
export { SaveManager } from './persistence/SaveManager.js';
export type { SaveData } from './persistence/SaveManager.js';
export { LocalStorageAdapter, ApiKeyStorage } from './persistence/StorageAdapter.js';
export type { IStorageAdapter } from './persistence/StorageAdapter.js';
export { LegacyExporter } from './persistence/LegacyExporter.js';
export type { LegacyExportOptions } from './persistence/LegacyExporter.js';

// Novel (Phase 2)
export { NovelCompiler } from './novel/NovelCompiler.js';

// Causal Graph (Phase 2)
export { CausalGraphEngine } from './causal/CausalGraphEngine.js';

// Butterfly Effect / Reverse Flow (Phase 4)
export { ButterflyEffect } from './causal/ButterflyEffect.js';
export type { WorldBranch, BranchComparison } from './causal/ButterflyEffect.js';

// NPC Autonomy (Phase 3)
export { NPCAutonomyEngine } from './npc/NPCAutonomyEngine.js';

// Map (Phase 3)
export { MapEngine } from './map/MapEngine.js';

// Audio (Phase 4)
export { AudioEngine } from './audio/AudioEngine.js';
