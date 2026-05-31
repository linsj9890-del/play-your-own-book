// ==========================================
// @poyb/engine — AIAdapter
// Unified interface for AI operations
// ==========================================

import type { ProviderId, Message, StreamChunk } from '@poyb/shared';
import { AIProviderError } from '@poyb/shared';
import { getProvider, type IAIProvider } from './providers/index.js';
import { OutputParser, type OutputParser as OutputParserType } from './OutputParser.js';
import { PromptBuilder } from './PromptBuilder.js';

export interface AIAdapterConfig {
  provider: ProviderId;
  model: string;
  apiKey: string;
  proxyUrl?: string;
}

export interface AIStreamCallbacks {
  onChunk: (delta: string) => void;
  onComplete?: (fullContent: string) => void;
  onError?: (error: Error) => void;
}

export class AIAdapter {
  private config: AIAdapterConfig;
  private provider: IAIProvider;
  private outputParser: OutputParserType;
  private promptBuilder: PromptBuilder;

  constructor(config: AIAdapterConfig) {
    this.config = config;
    const p = getProvider(config.provider);
    if (!p) throw new AIProviderError(`未知的 AI 提供商: ${config.provider}`, config.provider);
    this.provider = p;
    this.outputParser = new OutputParser();
    this.promptBuilder = new PromptBuilder();
  }

  get parser(): OutputParserType {
    return this.outputParser;
  }

  get builder(): PromptBuilder {
    return this.promptBuilder;
  }

  /**
   * Send a chat request (non-streaming).
   */
  async chat(systemPrompt: string, userMessage: string, history: Message[] = []): Promise<string> {
    const messages: Message[] = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: userMessage },
    ];

    const response = await this.provider.chat(
      {
        model: this.config.model,
        messages,
        temperature: 0.8,
      },
      this.config.apiKey,
      this.config.proxyUrl,
    );

    return response.content;
  }

  /**
   * Send a streaming chat request.
   */
  async chatStream(
    systemPrompt: string,
    userMessage: string,
    history: Message[],
    callbacks: AIStreamCallbacks,
  ): Promise<string> {
    const messages: Message[] = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: userMessage },
    ];

    let fullContent = '';

    try {
      const response = await this.provider.chatStream(
        {
          model: this.config.model,
          messages,
          temperature: 0.8,
        },
        this.config.apiKey,
        this.config.proxyUrl,
        (chunk: StreamChunk) => {
          fullContent += chunk.delta;
          callbacks.onChunk(chunk.delta);
        },
      );

      fullContent = response.content;
      callbacks.onComplete?.(fullContent);
    } catch (e) {
      callbacks.onError?.(e as Error);
      throw e;
    }

    return fullContent;
  }

  /**
   * Update the adapter configuration (e.g., switch provider/model).
   */
  reconfigure(config: Partial<AIAdapterConfig>): void {
    this.config = { ...this.config, ...config };
    if (config.provider) {
      const p = getProvider(config.provider);
      if (!p) throw new AIProviderError(`未知的 AI 提供商: ${config.provider}`, config.provider);
      this.provider = p;
    }
  }

  /** Get current config (without apiKey for serialization safety) */
  getSafeConfig(): Omit<AIAdapterConfig, 'apiKey'> {
    return {
      provider: this.config.provider,
      model: this.config.model,
      proxyUrl: this.config.proxyUrl,
    };
  }
}
