// ==========================================
// @poyb/shared — Package Entry Point
// ==========================================

// Types
export type * from './types/index.js';

// Constants
export { PROVIDER_DB, ALL_PROVIDERS } from './constants/providers.js';
export {
  DEFAULT_STATS,
  DEFAULT_PLAYER,
  DEFAULT_RULES,
  DEFAULT_WORLD,
  DEFAULT_IDLE_MINUTES,
  MAX_HISTORY_LENGTH,
  COMPRESSION_THRESHOLD,
  COMPRESSION_KEEP_RECENT,
  MAX_TIMELINE_ITEMS,
} from './constants/defaults.js';
export {
  BASE_SYSTEM_PROMPT,
  MEMORY_COMPRESSION_PROMPT,
  DESTINY_ROLL_PROMPT,
  EPIC_CRYSTALLIZE_PROMPT,
  NOVELIZATION_PROMPT,
} from './constants/prompts.js';

// Utils
export { extractJSONBlock, extractSection, cleanDisplayText } from './utils/jsonParser.js';
export { generateId } from './utils/idGenerator.js';
export { estimateTokens, estimateMessagesTokens } from './utils/tokenCounter.js';
export { sanitizeInput, sanitizeApiKey } from './utils/sanitizer.js';

// Error classes
export { AIProviderError, StateParseError, SaveLoadError } from './types/index.js';
