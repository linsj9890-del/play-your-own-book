// ==========================================
// @poyb/web — Settings Store
// 默认一把 Key 全通，高级模式可逐模块覆盖
// ==========================================

import { create } from 'zustand';
import type { ProviderId } from '@poyb/shared';
import { PROVIDER_DB } from '@poyb/shared';
import { sanitizeApiKey } from '@poyb/shared';

interface SettingsState {
  // ===== 主平台（默认）=====
  provider: ProviderId;
  apiKey: string;
  proxyUrl: string;

  // ===== 模型选择 =====
  textModel: string;
  imageModel: string;   // 空 = 不用
  ttsModel: string;     // web-speech = 浏览器内置

  // ===== 高级模式 =====
  advancedMode: boolean;
  // 图像覆盖
  imageOverrideProvider: ProviderId | '';
  imageOverrideKey: string;
  // TTS 覆盖
  ttsOverrideProvider: ProviderId | '';
  ttsOverrideKey: string;

  // ===== 通用 =====
  idleMinutes: number;

  // ===== Actions =====
  setProvider: (p: ProviderId) => void;
  setApiKey: (k: string) => void;
  setProxyUrl: (url: string) => void;
  setTextModel: (m: string) => void;
  setImageModel: (m: string) => void;
  setTTSModel: (m: string) => void;
  setAdvancedMode: (v: boolean) => void;
  setImageOverrideProvider: (p: ProviderId | '') => void;
  setImageOverrideKey: (k: string) => void;
  setTTSOverrideProvider: (p: ProviderId | '') => void;
  setTTSOverrideKey: (k: string) => void;
  setIdleMinutes: (min: number) => void;

  // ===== Computed（解析覆盖后的实际值）=====
  getImageProvider: () => ProviderId;
  getImageKey: () => string;
  getImageEndpoint: () => string;
  getImageModels: () => { id: string; name: string }[];
  getTTSProvider: () => ProviderId;
  getTTSKey: () => string;
  getTTSEndpoint: () => string;
  getTTSModels: () => { id: string; name: string }[];
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  provider: 'deepseek',
  apiKey: '',
  proxyUrl: '',
  textModel: 'deepseek-v4-flash',
  imageModel: '',
  ttsModel: 'web-speech',
  advancedMode: false,
  imageOverrideProvider: '',
  imageOverrideKey: '',
  ttsOverrideProvider: '',
  ttsOverrideKey: '',
  idleMinutes: 3,

  setProvider: (p) => {
    const cfg = PROVIDER_DB[p];
    set({
      provider: p,
      textModel: cfg.textModels[0]?.id || '',
      imageModel: cfg.imageModels?.[0]?.id || '',
      ttsModel: cfg.ttsModels ? (cfg.ttsModels[0]?.id || 'web-speech') : 'web-speech',
    });
  },
  setApiKey: (k) => set({ apiKey: sanitizeApiKey(k) }),
  setProxyUrl: (url) => set({ proxyUrl: url }),
  setTextModel: (m) => set({ textModel: m }),
  setImageModel: (m) => set({ imageModel: m }),
  setTTSModel: (m) => set({ ttsModel: m }),
  setAdvancedMode: (v) => set({ advancedMode: v }),
  setImageOverrideProvider: (p) => set({ imageOverrideProvider: p }),
  setImageOverrideKey: (k) => set({ imageOverrideKey: sanitizeApiKey(k) }),
  setTTSOverrideProvider: (p) => set({ ttsOverrideProvider: p }),
  setTTSOverrideKey: (k) => set({ ttsOverrideKey: sanitizeApiKey(k) }),
  setIdleMinutes: (min) => set({ idleMinutes: Math.max(1, Math.min(30, min)) }),

  // Computed: resolve override → actual
  getImageProvider: () => (get().advancedMode && get().imageOverrideProvider) ? (get().imageOverrideProvider as ProviderId) : get().provider,
  getImageKey: () => (get().advancedMode && get().imageOverrideKey) ? get().imageOverrideKey : get().apiKey,
  getImageEndpoint: () => {
    const p = get().getImageProvider();
    return PROVIDER_DB[p]?.imageEndpoint || '';
  },
  getImageModels: () => {
    const p = get().getImageProvider();
    return PROVIDER_DB[p]?.imageModels || [];
  },
  getTTSProvider: () => (get().advancedMode && get().ttsOverrideProvider) ? (get().ttsOverrideProvider as ProviderId) : get().provider,
  getTTSKey: () => (get().advancedMode && get().ttsOverrideKey) ? get().ttsOverrideKey : get().apiKey,
  getTTSEndpoint: () => {
    const p = get().getTTSProvider();
    return PROVIDER_DB[p]?.ttsEndpoint || '';
  },
  getTTSModels: () => {
    const p = get().getTTSProvider();
    return PROVIDER_DB[p]?.ttsModels || [];
  },
}));
