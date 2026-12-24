// What moves but changes nothing: falling machines, words, sparks and messages.
import type { Painter } from './painter';
import { C, HEAD } from './painter';

interface Fx { kind: 'fall' | 'word' | 'spark'; key: string; x: number; y: number; vx: number; vy: number; t: number; life: number; colour: string }
const TOAST = 3.2;

export class Effects {
  private list: Fx[] = [];
  private toasts: { s: string; t: number }[] = [];
  /** How much each machine is bouncing, 0 to 1. */
  readonly pulse: number[];
  private readonly drip: number[];

  /** calm: the player asked the system for less motion, so nothing falls or bounces. */
  constructor(machines: number, private readonly calm: boolean) { this.pulse = Array(machines).fill(0); this.drip = Array(machines).fill(0); }

  say(s: string): void { if (!this.toasts.some(t => t.s === s)) this.toasts.push({ s, t: 0 }); if (this.toasts.length > 4) this.toasts.splice(1, 1); }
  bounce(i: number): void { if (!this.calm) this.pulse[i] = 1; }
  word(s: string, x: number, y: number, colour: string): void { this.add('word', s, x, y, 0, -80, 0.85, colour); }
  fall(key: string, x: number, y: number, by: number): void { if (!this.calm) this.add('fall', key, x, y, 0, by, 0.55, ''); }
  burst(x: number, y: number): void {
    if (!this.calm) for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; this.add('spark', '', x, y, Math.cos(a) * 200, Math.sin(a) * 200, 0.6, ''); }
  }
  /** True when machine i, making rate a second, should show one more unit falling. */
  drips(i: number, rate: number, dt: number): boolean {
    this.drip[i] += Math.min(4, rate) * dt; if (this.drip[i] < 1) return false;
    this.drip[i] -= 1; return true;
  }
  update(dt: number): void {
    this.pulse.forEach((p, i) => { this.pulse[i] = Math.max(0, p - dt * 5); });
    for (const f of this.list) f.t += dt;
    this.list = this.list.filter(f => f.t < f.life);
    const t = this.toasts[0]; if (t && (t.t += dt * (this.toasts.length > 1 ? 1.6 : 1)) > TOAST) this.toasts.shift();
  }
  clear(): void { this.list = []; }
  /** The moving things; shift is how far the list under them has scrolled since y was measured. */
  draw(p: Painter, shift: number): void {
    for (const f of this.list) {
      const k = f.t / f.life, y = f.y + shift;
      if (f.kind === 'fall') p.sprite(f.key, f.x + Math.sin(k * Math.PI) * 22, y + f.vy * k * k, f.key === 'screw' ? 52 : 84, k * 2.4 - 1.2);
      else if (f.kind === 'word') p.text(f.key, f.x, y + f.vy * k, 46, f.colour, { align: 'center', font: HEAD });
      else { const z = 22 * (1 - k); p.fill(f.x + f.vx * k - z / 2, y + f.vy * k - z / 2, z, z, 0xffc83a); }
    }
  }
  drawToast(p: Painter, y: number): void {
    const t = this.toasts[0]; if (!t) return;
    const k = Math.max(0, Math.min(1, t.t * 6, (TOAST - t.t) * 4)), lift = this.calm ? 0 : 14 * (1 - k);
    p.alpha = k; p.plate(60, y - lift, 960, 92, 'gold'); p.text(t.s, 540, y + 46 - lift, 38, C.ink, { align: 'center', max: 900 }); p.alpha = 1;
  }
  private add(kind: Fx['kind'], key: string, x: number, y: number, vx: number, vy: number, life: number, colour: string): void {
    if (this.list.length < 90) this.list.push({ kind, key, x, y, vx, vy, t: 0, life, colour });
  }
}
