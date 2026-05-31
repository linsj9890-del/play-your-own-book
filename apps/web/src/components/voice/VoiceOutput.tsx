// ==========================================
// @poyb/web — VoiceOutput
// TTS controls — supports browser built-in + cloud TTS providers
// ==========================================

import { useCallback, useRef, useState, useEffect } from 'react';
import { useSettingsStore } from '../../stores/settingsStore.js';
import { generateTTS } from '../../services/AIService.js';

interface VoiceOutputProps {
  text: string;
  autoRead?: boolean;
  mode?: 'game' | 'storyteller';
}

export function VoiceOutput({ text, autoRead, mode = 'game' }: VoiceOutputProps) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const cloudAudioRef = useRef<HTMLAudioElement | null>(null);

  const isWebSpeech = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

  const speak = useCallback(async () => {
    const settings = useSettingsStore.getState();
    const cleanText = text.replace(/<[^>]*>/g, '').trim().slice(0, 1000);
    if (!cleanText) return;

    // web-speech → browser built-in
    if (settings.ttsModel === 'web-speech' || !settings.ttsModel) {
      fallbackWebSpeech(cleanText);
      return;
    }

    // Cloud TTS via selected provider
    try {
      setIsSpeaking(true);
      const audioUrl = await generateTTS(cleanText);
      if (audioUrl) {
        const audio = new Audio(audioUrl);
        audio.onended = () => setIsSpeaking(false);
        audio.onerror = () => { setIsSpeaking(false); fallbackWebSpeech(cleanText); };
        cloudAudioRef.current = audio;
        await audio.play();
      } else {
        fallbackWebSpeech(cleanText);
      }
    } catch (e) {
      console.warn('[TTS] Cloud TTS failed:', e);
      fallbackWebSpeech(cleanText);
    }
  }, [text, mode]);

  const fallbackWebSpeech = useCallback((cleanText: string) => {
    if (!isWebSpeech()) { setIsSpeaking(false); return; }
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(cleanText);
    if (mode === 'storyteller') {
      utterance.rate = 0.85;
      utterance.pitch = 0.9;
    } else {
      utterance.rate = 1;
      utterance.pitch = 1;
    }
    const voices = window.speechSynthesis.getVoices();
    const zhVoice = voices.find((v) => v.lang.startsWith('zh'));
    if (zhVoice) utterance.voice = zhVoice;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => { setIsSpeaking(false); setIsPaused(false); };
    utterance.onerror = () => { setIsSpeaking(false); setIsPaused(false); };
    window.speechSynthesis.speak(utterance);
  }, [mode]);

  const pause = useCallback(() => {
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, []);

  const resume = useCallback(() => {
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, []);

  const stop = useCallback(() => {
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
    setIsPaused(false);
  }, []);

  // Auto-read when new text arrives
  useEffect(() => {
    if (autoRead && text.trim()) {
      speak();
    }
  }, [autoRead, text, speak]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cleanup on unmount
  useEffect(() => {
    return () => window.speechSynthesis.cancel();
  }, []);

  if (!text.trim()) return null;

  return (
    <div className="flex items-center gap-1">
      {!isSpeaking ? (
        <button
          onClick={speak}
          title="朗读"
          className="p-1 text-xs text-[#888] hover:text-[var(--color-theme)] transition-colors"
        >
          🔊
        </button>
      ) : isPaused ? (
        <button
          onClick={resume}
          title="继续"
          className="p-1 text-xs text-[var(--color-theme)] transition-colors"
        >
          ▶️
        </button>
      ) : (
        <button
          onClick={pause}
          title="暂停"
          className="p-1 text-xs text-[var(--color-theme)] transition-colors"
        >
          ⏸️
        </button>
      )}
      {isSpeaking && (
        <button
          onClick={stop}
          title="停止"
          className="p-1 text-xs text-[#888] hover:text-[#ff4444] transition-colors"
        >
          ⏹️
        </button>
      )}
      {isSpeaking && !isPaused && (
        <span className="flex gap-0.5 ml-1">
          <span className="w-0.5 h-2 bg-[var(--color-theme)] animate-[eq_0.5s_ease-in-out_infinite_alternate]" />
          <span className="w-0.5 h-3 bg-[var(--color-theme)] animate-[eq_0.5s_ease-in-out_infinite_alternate] [animation-delay:0.15s]" />
          <span className="w-0.5 h-1.5 bg-[var(--color-theme)] animate-[eq_0.5s_ease-in-out_infinite_alternate] [animation-delay:0.3s]" />
        </span>
      )}
    </div>
  );
}
