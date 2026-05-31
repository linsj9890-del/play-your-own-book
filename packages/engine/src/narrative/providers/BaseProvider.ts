// ==========================================
// @poyb/engine — Base AI Provider
// ==========================================

import type { ProviderConfig, ChatRequest, ChatResponse, StreamChunk } from '@poyb/shared';
import { PROVIDER_DB, AIProviderError } from '@poyb/shared';

export interface IAIProvider {
  readonly id: string;
  readonly name: string;
  readonly endpoint: string;
  readonly models: { id: string; name: string }[];

  chat(request: ChatRequest, apiKey: string, proxyUrl?: string): Promise<ChatResponse>;
  chatStream(
    request: ChatRequest,
    apiKey: string,
    proxyUrl: string | undefined,
    onChunk: (chunk: StreamChunk) => void,
  ): Promise<ChatResponse>;
}

export abstract class BaseProvider implements IAIProvider {
  abstract readonly id: string;
  abstract readonly name: string;

  get endpoint(): string {
    return PROVIDER_DB[this.id as keyof typeof PROVIDER_DB]?.textEndpoint || '';
  }

  get models(): { id: string; name: string }[] {
    return PROVIDER_DB[this.id as keyof typeof PROVIDER_DB]?.textModels || [];
  }

  protected buildUrl(proxyUrl?: string): string {
    return proxyUrl ? proxyUrl + this.endpoint : this.endpoint;
  }

  protected buildHeaders(apiKey: string): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    };
  }

  async chat(request: ChatRequest, apiKey: string, proxyUrl?: string): Promise<ChatResponse> {
    const url = this.buildUrl(proxyUrl);
    const headers = this.buildHeaders(apiKey);

    const body: Record<string, unknown> = {
      model: request.model,
      messages: request.messages,
      temperature: request.temperature ?? 0.8,
      max_tokens: request.maxTokens ?? 2048,
    };

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[${this.id}] API error (${res.status}):`, errText);
      throw new AIProviderError(`API 请求失败: ${errText}`, this.id, res.status);
    }

    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? '';

    return {
      content,
      finishReason: data.choices?.[0]?.finish_reason,
      usage: data.usage
        ? { promptTokens: data.usage.prompt_tokens, completionTokens: data.usage.completion_tokens }
        : undefined,
    };
  }

  async chatStream(
    request: ChatRequest,
    apiKey: string,
    proxyUrl: string | undefined,
    onChunk: (chunk: StreamChunk) => void,
  ): Promise<ChatResponse> {
    const url = this.buildUrl(proxyUrl);
    const headers = this.buildHeaders(apiKey);

    const body: Record<string, unknown> = {
      model: request.model,
      messages: request.messages,
      temperature: request.temperature ?? 0.8,
      max_tokens: request.maxTokens ?? 2048,
      stream: true,
    };

    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error(`[${this.id}] Stream error (${res.status}):`, errText);
      throw new AIProviderError(`流式请求失败: ${errText}`, this.id, res.status);
    }

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let fullContent = '';
    let buffer = '';
    let finishReason: 'stop' | 'length' | 'error' | undefined;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (!line.startsWith('data: ')) continue;
        const data = line.slice(6).trim();
        if (data === '[DONE]') continue;

        try {
          const parsed = JSON.parse(data);
          const delta = parsed.choices?.[0]?.delta?.content ?? '';
          if (delta) {
            fullContent += delta;
            onChunk({ delta });
          }
          if (parsed.choices?.[0]?.finish_reason) {
            finishReason = parsed.choices[0].finish_reason;
          }
        } catch {
          // Skip malformed SSE lines
        }
      }
    }

    return { content: fullContent, finishReason };
  }
}
