import { VoiceOutput } from '../voice/VoiceOutput.js';

interface StoryNodeProps {
  type: 'player' | 'ai' | 'error' | 'system';
  content: string;
  raw?: boolean;
}

export function StoryNode({ type, content, raw }: StoryNodeProps) {
  const styles: Record<string, string> = {
    player: 'text-right text-[var(--color-theme)] font-sans text-sm tracking-wider opacity-80',
    ai: 'pl-5 border-l-2 border-[rgba(0,240,255,0.1)] [text-shadow:0_2px_4px_rgba(0,0,0,0.8)]',
    error: 'text-[#ff4444]',
    system: 'text-[var(--color-text-muted)] text-center text-xs',
  };

  // Strip HTML for TTS
  const plainText = content.replace(/<[^>]*>/g, '');

  return (
    <div className={`mb-8 animate-slide-up ${styles[type]}`}>
      {type === 'ai' && plainText.trim() && (
        <div className="flex justify-end mb-1">
          <VoiceOutput text={plainText} mode="game" />
        </div>
      )}
      {raw ? (
        <div className="leading-8 text-[1.15em] text-[#d1d1d1]" dangerouslySetInnerHTML={{ __html: content }} />
      ) : (
        <div className="leading-8 text-[1.15em] text-[#d1d1d1]">{content}</div>
      )}
    </div>
  );
}
