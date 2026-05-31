import type { ProviderConfig, ProviderId } from '../types/index.js';

// ==========================================
// @poyb/shared — AI Provider Database
// 端点 & 模型已根据官方文档验证 (2026-05)
// ==========================================

export const PROVIDER_DB: Record<ProviderId, ProviderConfig> = {
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek (深度求索)',
    textEndpoint: 'https://api.deepseek.com/v1/chat/completions',
    textModels: [
      { id: 'deepseek-v4-pro', name: 'V4 Pro (旗舰 · 1.6T/49B · 1M上下文)' },
      { id: 'deepseek-v4-flash', name: 'V4 Flash (推荐 · 284B/13B · 极速)' },
    ],
  },
  zhipu: {
    id: 'zhipu',
    name: '智谱 AI (GLM)',
    textEndpoint: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    textModels: [
      { id: 'glm-5.1', name: 'GLM-5.1 (旗舰 · 8h自主Agent)' },
      { id: 'glm-5', name: 'GLM-5 (744B · 开源SOTA)' },
      { id: 'glm-4.7', name: 'GLM-4.7 (专业 · Coding专精)' },
      { id: 'glm-4.7-flash', name: 'GLM-4.7-Flash (免费 · 3B激活)' },
    ],
    imageEndpoint: 'https://open.bigmodel.cn/api/paas/v4/images/generations',
    imageModels: [
      { id: 'cogview-3-flash', name: 'CogView-3-Flash (推荐)' },
      { id: 'cogview-4', name: 'CogView-4 (旗舰)' },
    ],
  },
  moonshot: {
    id: 'moonshot',
    name: '月之暗面 (Kimi)',
    textEndpoint: 'https://api.moonshot.ai/v1/chat/completions',
    textModels: [
      { id: 'kimi-k2.6', name: 'Kimi K2.6 (旗舰 · 12h编码 · 300子Agent)' },
      { id: 'kimi-k2.5', name: 'Kimi K2.5 (多模态 · 256K上下文)' },
    ],
  },
  qwen: {
    id: 'qwen',
    name: '阿里通义千问',
    textEndpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    textModels: [
      { id: 'qwen3.7-max', name: 'Qwen3.7-Max (旗舰 · 1M上下文 · 新架构)' },
      { id: 'qwen3.6-plus', name: 'Qwen3.6-Plus (推荐 · 1M · 编程最强)' },
      { id: 'qwen3.5-plus', name: 'Qwen3.5-Plus (性价比 · ¥0.8/百万)' },
      { id: 'qwen-turbo', name: 'Qwen Turbo (极速 · 低延迟)' },
    ],
    imageEndpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text2image/image-synthesis',
    imageModels: [
      { id: 'wanx2.6-t2i', name: '通义万相 2.6 (推荐)' },
      { id: 'wanx2.1-t2i-turbo', name: '通义万相 2.1 Turbo (快速)' },
    ],
    ttsEndpoint: 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation',
    ttsModels: [
      { id: 'qwen3-tts-flash', name: 'Qwen-TTS Flash (推荐)' },
      { id: 'cosyvoice-v3.5-flash', name: 'CosyVoice 3.5 Flash' },
    ],
  },
  doubao: {
    id: 'doubao',
    name: '字节豆包',
    textEndpoint: 'https://ark.cn-beijing.volces.com/api/v3/chat/completions',
    textModels: [
      { id: 'doubao-seed-2-0-pro-260215', name: 'Seed 2.0 Pro (旗舰 · 多模态)' },
      { id: 'doubao-seed-2-0-lite-260215', name: 'Seed 2.0 Lite (推荐 · 轻量)' },
      { id: 'doubao-seed-2-0-mini-260215', name: 'Seed 2.0 Mini (极速 · 高并发)' },
    ],
    imageEndpoint: 'https://ark.cn-beijing.volces.com/api/v3/images/generations',
    imageModels: [
      { id: 'doubao-seedream-5-0-260128', name: 'Seedream 5.0 (推荐)' },
    ],
  },
  xiaomi: {
    id: 'xiaomi',
    name: '小米 MiMo',
    textEndpoint: 'https://api.xiaomimimo.com/v1/chat/completions',
    textModels: [
      { id: 'mimo-v2.5-pro', name: 'MiMo V2.5 Pro (旗舰 · 1T/42B · 1M上下文)' },
      { id: 'mimo-v2.5', name: 'MiMo V2.5 (全模态 · 文本/图像/音频/视频 · 原生多模态)' },
    ],
    // MiMo 无独立 REST 图像/TTS 端点，多模态能力通过 chat API 原生支持
  },
  openai: {
    id: 'openai',
    name: 'OpenAI (国际)',
    textEndpoint: 'https://api.openai.com/v1/chat/completions',
    textModels: [
      { id: 'gpt-4.1', name: 'GPT-4.1 (旗舰 · 最新)' },
      { id: 'gpt-4o', name: 'GPT-4o (推荐 · 多模态)' },
      { id: 'gpt-4o-mini', name: 'GPT-4o Mini (性价比 · 经济)' },
    ],
    imageEndpoint: 'https://api.openai.com/v1/images/generations',
    imageModels: [
      { id: 'dall-e-3', name: 'DALL-E 3 (推荐)' },
    ],
    ttsEndpoint: 'https://api.openai.com/v1/audio/speech',
    ttsModels: [
      { id: 'tts-1', name: 'TTS-1 (推荐)' },
      { id: 'tts-1-hd', name: 'TTS-1 HD (高音质)' },
    ],
  },
};

export const ALL_PROVIDERS: ProviderId[] = Object.keys(PROVIDER_DB) as ProviderId[];
