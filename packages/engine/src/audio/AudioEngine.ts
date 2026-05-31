// ==========================================
// @poyb/engine — AudioEngine (stub for Phase 4)
// Audio mood mapping — actual playback is in the web layer via Tone.js
// ==========================================

import type { AudioMood } from '@poyb/shared';

export class AudioEngine {
  private _currentMood: AudioMood = 'peaceful';
  private _enabled = true;

  get currentMood(): AudioMood {
    return this._currentMood;
  }

  get enabled(): boolean {
    return this._enabled;
  }

  /** Map a mood string from AI output to a canonical AudioMood value. */
  mapMood(rawMood: string): AudioMood {
    const mood = rawMood.toLowerCase();
    if (mood.includes('dark') || mood.includes('tense')) return 'tense';
    if (mood.includes('crisis') || mood.includes('danger')) return 'crisis';
    if (mood.includes('epic') || mood.includes('grand')) return 'epic';
    return 'peaceful';
  }

  setMood(mood: AudioMood): void {
    this._currentMood = mood;
  }

  setEnabled(enabled: boolean): void {
    this._enabled = enabled;
  }

  /**
   * Get musical parameters for the current mood.
   * Actual sound synthesis is handled by the UI layer (Tone.js).
   */
  getMoodParams(): { notes: string[]; interval: string; color: string } {
    switch (this._currentMood) {
      case 'dark':
      case 'tense':
      case 'crisis':
        return { notes: ['C2', 'Eb2', 'Gb2'], interval: '2n', color: '#ff4444' };
      case 'epic':
      case 'grand':
        return { notes: ['C3', 'G3', 'C4'], interval: '1n', color: '#d4af37' };
      default:
        return { notes: ['C3', 'D3', 'E3', 'A3'], interval: '1m', color: '#00f0ff' };
    }
  }

  reset(): void {
    this._currentMood = 'peaceful';
  }
}
