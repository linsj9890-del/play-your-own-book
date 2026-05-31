// ==========================================
// @poyb/web — VoiceInput
// Microphone button for speech-to-text input
// ==========================================

import { useCallback, useRef, useState } from 'react';

interface VoiceInputProps {
  onResult: (transcript: string) => void;
  disabled?: boolean;
}

export function VoiceInput({ onResult, disabled }: VoiceInputProps) {
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(() => {
    return !!(window as any).SpeechRecognition || !!(window as any).webkitSpeechRecognition;
  });
  const recognitionRef = useRef<any>(null);

  const startListening = useCallback(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (!recognitionRef.current) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.lang = 'zh-CN';
      recognitionRef.current.interimResults = false;
      recognitionRef.current.continuous = false;
      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0]?.[0]?.transcript ?? '';
        if (transcript.trim()) {
          onResult(transcript.trim());
        }
        setIsListening(false);
      };
      recognitionRef.current.onerror = () => setIsListening(false);
      recognitionRef.current.onend = () => setIsListening(false);
    }

    try {
      recognitionRef.current.start();
      setIsListening(true);
    } catch {
      setIsListening(false);
    }
  }, [onResult]);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  }, []);

  if (!isSupported) return null;

  return (
    <button
      onClick={isListening ? stopListening : startListening}
      disabled={disabled}
      title={isListening ? '正在聆听...点击停止' : '语音输入'}
      className={`p-2 rounded-full text-lg transition-all ${
        isListening
          ? 'bg-red-500 text-white animate-pulse shadow-[0_0_15px_rgba(255,0,0,0.5)]'
          : 'bg-transparent text-[#888] hover:text-[var(--color-theme)] hover:border-[var(--color-theme)] border border-[#333]'
      } disabled:opacity-40 disabled:cursor-not-allowed`}
    >
      🎤
    </button>
  );
}
