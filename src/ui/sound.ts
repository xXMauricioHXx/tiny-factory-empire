// Sound: started on the first gesture, scheduled on the audio clock. Plain Web Audio, so a check
// can inject window.GAME_AUDIO. The screens name a sound; what it is made of is here.
import { audioContext } from '../hook';

type Note = [freq: number, seconds: number, type: OscillatorType, volume: number, after?: number];
const rise = (notes: number[], dur: number, gap: number): Note[] => notes.map((f, i) => [f, dur, 'triangle', 0.35, i * gap]);
const SOUNDS = {
  tap: [[170, 0.07, 'triangle', 0.5], [920, 0.04, 'square', 0.07]],
  buy: [[330, 0.08, 'triangle', 0.4], [495, 0.12, 'triangle', 0.4, 0.06]],
  denied: [[110, 0.12, 'sawtooth', 0.15]],
  click: [[600, 0.04, 'triangle', 0.25]],
  crit: [[880, 0.06, 'triangle', 0.12], [1320, 0.08, 'triangle', 0.1, 0.05]],
  milestone: rise([523, 659, 784, 1047], 0.2, 0.07),
  fanfare: rise([392, 523, 659, 784, 1047], 0.35, 0.1),
} satisfies Record<string, Note[]>;
export type SoundName = keyof typeof SOUNDS;

export class Sound {
  muted = false;
  private live: { ac: AudioContext; out: GainNode } | null = null;
  constructor(private readonly volume: number) {}

  /** Call on a gesture: browsers allow no sound before one. */
  start(): void {
    if (!this.live) { const ac = audioContext(), out = ac.createGain(); out.connect(ac.destination); this.live = { ac, out }; this.level(); }
    if (this.live.ac.state === 'suspended') void this.live.ac.resume();
  }
  toggle(): void { this.muted = !this.muted; this.level(); }
  play(name: SoundName): void {
    if (!this.live || this.muted) return;
    const { ac, out } = this.live;
    for (const [freq, dur, type, vol, after = 0] of SOUNDS[name] as Note[]) {
      const t = ac.currentTime + after, o = ac.createOscillator(), g = ac.createGain();
      o.type = type; o.frequency.value = freq;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(out); o.start(t); o.stop(t + dur);
    }
  }
  private level(): void { if (this.live) this.live.out.gain.value = this.muted ? 0 : this.volume; }
}
