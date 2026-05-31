// ==========================================
// @poyb/engine — Provider Registry (中文市场为主)
// ==========================================

import type { ProviderId } from '@poyb/shared';
import { DeepSeekProvider } from './DeepSeekProvider.js';
import { ZhipuProvider } from './ZhipuProvider.js';
import { MoonshotProvider } from './MoonshotProvider.js';
import { QwenProvider } from './QwenProvider.js';
import { DoubaoProvider } from './DoubaoProvider.js';
import { XiaomiProvider } from './XiaomiProvider.js';
import { OpenAIProvider } from './OpenAIProvider.js';
import { BaseProvider, type IAIProvider } from './BaseProvider.js';

export { BaseProvider };
export type { IAIProvider };
export { DeepSeekProvider } from './DeepSeekProvider.js';
export { ZhipuProvider } from './ZhipuProvider.js';
export { MoonshotProvider } from './MoonshotProvider.js';
export { QwenProvider } from './QwenProvider.js';
export { DoubaoProvider } from './DoubaoProvider.js';
export { XiaomiProvider } from './XiaomiProvider.js';
export { OpenAIProvider } from './OpenAIProvider.js';

const registry = new Map<ProviderId, IAIProvider>();

function register(provider: IAIProvider): void {
  registry.set(provider.id as ProviderId, provider);
}

register(new DeepSeekProvider());
register(new ZhipuProvider());
register(new MoonshotProvider());
register(new QwenProvider());
register(new DoubaoProvider());
register(new XiaomiProvider());
register(new OpenAIProvider());

export function getProvider(id: ProviderId): IAIProvider | undefined {
  return registry.get(id);
}

export function listProviders(): IAIProvider[] {
  return Array.from(registry.values());
}
