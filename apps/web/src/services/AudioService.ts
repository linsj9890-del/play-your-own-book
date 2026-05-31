// ==========================================
// @poyb/web — Audio Service
// Tone.js wrapper for BGM, heartbeat, and mood transitions
// ==========================================

import type { AudioMood } from '@poyb/shared';
import { AudioEngine } from '@poyb/engine';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  var Tone: any;
}

export class AudioService {
  private engine = new AudioEngine();
  private synth: any = null;
  private loop: any = null;
  private heartbeat: any = null;
  private initialized = false;

  init(): void {
    if (typeof Tone === 'undefined') return;
    if (Tone.context.state !== 'running') Tone.start();

    try {
      const reverb = new Tone.Reverb(4).toDestination();
      this.synth = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 2, release: 5 },
      }).connect(reverb);
      this.synth.volume.value = -12;

      this.heartbeat = new Tone.MembraneSynth().toDestination();
      this.heartbeat.volume.value = -5;

      Tone.Transport.start();
      this.initialized = true;
    } catch {
      console.warn('Tone.js initialization failed');
    }
  }

  playHeartbeat(): void {
    if (!this.heartbeat) return;
    let time = Tone.now();
    for (let i = 0; i < 6; i++) {
      this.heartbeat.triggerAttackRelease('C1', '8n', time);
      this.heartbeat.triggerAttackRelease('C1', '8n', time + 0.3);
      time += 1.5;
    }
  }

  setMood(mood: string): void {
    const audioMood = this.engine.mapMood(mood);
    this.engine.setMood(audioMood);

    if (this.loop) {
      this.loop.stop();
      this.loop = null;
    }

    if (!this.synth) return;

    const params = this.engine.getMoodParams();
    this.loop = new Tone.Loop(
      (time: number) => {
        const note = params.notes[Math.floor(Math.random() * params.notes.length)];
        this.synth.triggerAttackRelease(note, '2n', time);
      },
      params.interval,
    ).start(0);
  }

  stopBGM(): void {
    if (this.loop) {
      this.loop.stop();
      this.loop = null;
    }
  }

  destroy(): void {
    this.stopBGM();
    if (this.synth) {
      this.synth.dispose();
      this.synth = null;
    }
    if (this.heartbeat) {
      this.heartbeat.dispose();
      this.heartbeat = null;
    }
    this.initialized = false;
  }

  get isInitialized(): boolean {
    return this.initialized;
  }
}

let _audioService: AudioService | null = null;

export function getAudioService(): AudioService {
  if (!_audioService) _audioService = new AudioService();
  return _audioService;
}
