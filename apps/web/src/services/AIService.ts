// ==========================================
// @poyb/web — AI Service (统一三模路由)
// 一个平台一把 Key → 文本 + 图像 + TTS
// ==========================================

import { AIAdapter } from '@poyb/engine';
import { useSettingsStore } from '../stores/settingsStore.js';

let _adapter: AIAdapter | null = null;

// ============= Built-in Proxy Helper =============

/** Route API call through built-in Vite proxy (no CORS) or user-provided proxy URL. */
async function proxyFetch(endpoint: string, options: {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  proxyUrl?: string;
}): Promise<Response> {
  const { proxyUrl, ...fetchOpts } = options;

  if (proxyUrl) {
    const url = proxyUrl + endpoint;
    return fetch(url, {
      method: fetchOpts.method || 'POST',
      headers: fetchOpts.headers,
      body: fetchOpts.body,
    });
  }

  const builtInProxy = import.meta.env.DEV ? 'http://localhost:3001/' : '/api/proxy';
  return fetch(builtInProxy, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url: endpoint,
      method: fetchOpts.method || 'POST',
      headers: fetchOpts.headers || {},
      body: fetchOpts.body || '',
    }),
  });
}

// ============= Text AI =============

export function getAIAdapter(): AIAdapter {
  const s = useSettingsStore.getState();
  if (_adapter) {
    _adapter.reconfigure({
      provider: s.provider,
      model: s.textModel,
      apiKey: s.apiKey,
      proxyUrl: s.proxyUrl || undefined,
    });
  } else {
    _adapter = new AIAdapter({
      provider: s.provider,
      model: s.textModel,
      apiKey: s.apiKey,
      proxyUrl: s.proxyUrl || undefined,
    });
  }
  return _adapter;
}

export function createAIAdapter(apiKey: string): AIAdapter {
  const s = useSettingsStore.getState();
  _adapter = new AIAdapter({
    provider: s.provider,
    model: s.textModel,
    apiKey,
    proxyUrl: s.proxyUrl || undefined,
  });
  return _adapter;
}

// ============= Image Generation =============

export async function generateImage(prompt: string): Promise<string> {
  const s = useSettingsStore.getState();
  const provider = s.getImageProvider();
  const key = s.getImageKey();
  const endpoint = s.getImageEndpoint();
  const models = s.getImageModels();
  const model = s.imageModel || models[0]?.id || '';
  const proxy = s.proxyUrl;

  // No image support → fallback to free Pollinations
  if (!endpoint || !models.length) {
    return pollinationsImage(prompt);
  }

  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };

  try {
    switch (provider) {
    case 'qwen': {
      const res = await proxyFetch(endpoint, { headers, body: JSON.stringify({ model, input: { prompt }, parameters: { size: '1024*1024', n: 1 } }), proxyUrl: proxy });
      if (!res.ok) throw new Error(`通义万相: ${await res.text()}`);
      const data = await res.json();
      if (data.output?.task_id) {
        const taskEndpoint = `https://dashscope.aliyuncs.com/api/v1/tasks/${data.output.task_id}`;
        for (let i = 0; i < 20; i++) {
          await new Promise(r => setTimeout(r, 2000));
          const tr = await proxyFetch(taskEndpoint, { headers, method: 'GET', proxyUrl: proxy });
          const td = await tr.json();
          if (td.output?.task_status === 'SUCCEEDED') return td.output?.results?.[0]?.url || '';
        }
      }
      throw new Error('通义万相超时');
    }
    default: {
      const res = await proxyFetch(endpoint, { headers, body: JSON.stringify({ model, prompt, n: 1, size: '1024x1024' }), proxyUrl: proxy });
      if (!res.ok) throw new Error(`图像: ${await res.text()}`);
      const data = await res.json();
      return data.data?.[0]?.url || '';
    }
    }
  } catch (e) {
    console.warn('[Image] API failed, fallback to Pollinations:', (e as Error).message);
    return pollinationsImage(prompt);
  }
}

function pollinationsImage(prompt: string): string {
  return `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=432&nofeed=true`;
}

// ============= TTS =============

export async function generateTTS(text: string): Promise<string | null> {
  const s = useSettingsStore.getState();
  const provider = s.getTTSProvider();
  const key = s.getTTSKey();
  const endpoint = s.getTTSEndpoint();
  const models = s.getTTSModels();
  const model = s.ttsModel || models[0]?.id || '';

  if (s.ttsModel === 'web-speech' || !endpoint || !models.length) {
    return null;
  }

  const proxy = s.proxyUrl;
  const cleanText = text.replace(/<[^>]*>/g, '').trim().slice(0, 500);
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` };

  try {
    switch (provider) {
      case 'qwen': {
        const res = await proxyFetch(endpoint, { headers, body: JSON.stringify({ model, input: { text: cleanText } }), proxyUrl: proxy });
        if (!res.ok) throw new Error(`Qwen TTS: ${await res.text()}`);
        const data = await res.json();
        if (data.output?.task_id) {
          const taskEndpoint = `https://dashscope.aliyuncs.com/api/v1/tasks/${data.output.task_id}`;
          for (let i = 0; i < 15; i++) {
            await new Promise(r => setTimeout(r, 1000));
            const tr = await proxyFetch(taskEndpoint, { headers, method: 'GET', proxyUrl: proxy });
            const td = await tr.json();
            if (td.output?.task_status === 'SUCCEEDED') return td.output?.results?.[0]?.url || '';
          }
        }
        throw new Error('Qwen TTS 超时');
      }
      default: {
        const res = await proxyFetch(endpoint, { headers, body: JSON.stringify({ model, input: cleanText, voice: 'alloy', response_format: 'mp3' }), proxyUrl: proxy });
        if (!res.ok) throw new Error(`TTS: ${await res.text()}`);
        const blob = await res.blob();
        return URL.createObjectURL(blob);
      }
    }
  } catch (e) {
    console.warn('[TTS] Cloud TTS failed:', (e as Error).message);
    return null;
  }
}
