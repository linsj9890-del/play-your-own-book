import { useState, useRef, useCallback } from 'react';
import { Button } from '../ui/Button.js';
import { VoiceInput } from '../voice/VoiceInput.js';

interface InputBarProps {
  onAction: (action: string) => void;
  disabled?: boolean;
  placeholder?: string;
}

export function InputBar({ onAction, disabled, placeholder }: InputBarProps) {
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onAction(trimmed);
    setValue('');
  }, [value, disabled, onAction]);

  const handleVoiceResult = useCallback(
    (transcript: string) => {
      setValue(transcript);
      // Auto-submit voice input after a brief pause for the user to see
      setTimeout(() => {
        if (transcript.trim() && !disabled) {
          onAction(transcript.trim());
          setValue('');
        }
      }, 800);
    },
    [disabled, onAction],
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    },
    [handleSubmit],
  );

  return (
    <div className="flex gap-4 bg-[var(--color-panel)] p-4 rounded-lg border border-[#1a1a1a] items-center">
      <VoiceInput onResult={handleVoiceResult} disabled={disabled} />
      <input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        placeholder={placeholder || '世界在等你行动，输入决定并按 Enter...'}
        autoComplete="off"
        className="flex-1 bg-transparent border-0 text-lg text-white outline-none font-sans placeholder:text-[#555] disabled:opacity-50"
      />
      <Button onClick={handleSubmit} disabled={disabled || !value.trim()}>
        衍 化
      </Button>
    </div>
  );
}
