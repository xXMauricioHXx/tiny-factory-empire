// The factory's rules (design/game-brief.md): the machine chain, sectors, workers and managers.
// No browser and no drawing here: the screens read this, call its commands and drain its events.
import type { GameData, Goal, Manager } from './data';

/** Everything a save keeps. Machines, sectors and workers are indexed as in data/. */
export interface State {
  v: 2;
  t: number; coins: number; sold: number; taps: number; crits: number;
  /** Units in hand, units paid for (prices grow with these) and units ever obtained (milestones). */
  own: number[]; bought: number[]; total: number[];
  unlocked: boolean[];
  /** How many sectors are open, and which are complete. */
  open: number; done: boolean[];
  hired: number[];
  /** crew[machine][worker kind] */
  crew: number[][];
  managers: string[];
  /** The manager on each machine. */
  posted: (string | null)[];
  won: boolean;
}

/** What just happened, for sound, messages and effects. */
export interface GameEvent {
  kind: 'buy' | 'tap' | 'milestone' | 'unlock' | 'sector_done' | 'sector_open' | 'hire' | 'assign' | 'manager' | 'crit' | 'denied' | 'win';
  i?: number; n?: number; id?: string;
}
export interface Price { coins: number; units: number }
/** A machine as it might be, for a preview before the player commits. */
export interface WhatIf { own?: number; total?: number; crew?: number[]; manager?: string | null }

/** A new factory: one machine of the first kind and nothing else. */
export function newState(d: GameData): State {
  const n = d.machines.length, first = (i: number): number => (i ? 0 : 1);
  return {
    v: 2, t: 0, coins: 0, sold: 0, taps: 0, crits: 0,
    own: d.machines.map((_, i) => first(i)), bought: Array(n).fill(0), total: d.machines.map((_, i) => first(i)),
    unlocked: d.machines.map((_, i) => i === 0), open: 1, done: d.sectors.map(() => false),
    hired: d.workers.map(() => 0), crew: d.machines.map(() => d.workers.map(() => 0)),
    managers: [], posted: Array(n).fill(null), won: false,
  };
}

export class Factory {
  /** Drained by the screens. */
  events: GameEvent[] = [];
  /** Seconds of critical output left on each machine. */
  readonly critLeft: number[];
  private second = 0;
  private readonly marks: number[];
  private readonly sectorOfMachine: number[];
  private readonly managerById: Map<string, Manager>;

  constructor(readonly data: GameData, private readonly rng: () => number, public state: State = newState(data)) {
    const t = data.tuning;
    this.marks = [t.milestone_1, t.milestone_2, t.milestone_3, t.milestone_4, t.milestone_5, t.milestone_6];
    this.sectorOfMachine = data.machines.map(m => data.sectors.findIndex(s => s.machines.includes(m.id)));
    this.managerById = new Map(data.managers.map(m => [m.id, m]));
    this.critLeft = data.machines.map(() => 0);
  }

  // ---- Reading ----------------------------------------------------------------------------
  machine(id: string): number { return this.data.machines.findIndex(m => m.id === id); }
  sectorOf(i: number): number { return this.sectorOfMachine[i]; }
  manager(id: string | null | undefined): Manager | undefined { return id ? this.managerById.get(id) : undefined; }
  milestonesPassed(total: number): number { return this.marks.filter(m => total >= m).length; }
  nextMilestone(total: number): number | undefined { return this.marks.find(m => total < m); }

  /** The sum of one manager effect on machine i: its own manager, or for sector_* any in its sector. */
  private managed(kind: string, i: number, w?: WhatIf): number {
    let sum = 0;
    this.state.posted.forEach((id, at) => {
      const m = this.manager(at === i && w?.manager !== undefined ? w.manager : id);
      if (m?.effect.kind === kind && (at === i || (kind.startsWith('sector_') && this.sectorOf(at) === this.sectorOf(i)))) sum += m.effect.value;
    });
    return sum;
  }
  private crewed(key: 'output' | 'speed' | 'crit' | 'discount', i: number, w?: WhatIf): number {
    const crew = w?.crew ?? this.state.crew[i];
    return this.data.workers.reduce((a, k, n) => a + crew[n] * (k[key] ?? 0), 0);
  }
  private finished(pick: (b: GameData['sectors'][number]['bonus'], sector: number) => number): number {
    return this.data.sectors.reduce((a, s, n) => a + (this.state.done[n] ? pick(s.bonus, n) : 0), 0);
  }

  /** Units a second machine i makes, without criticals; pass a WhatIf to preview a change. */
  output(i: number, w?: WhatIf): number {
    const s = this.state, own = w?.own ?? s.own[i], total = w?.total ?? s.total[i];
    return own * this.data.machines[i].rate * this.data.tuning.milestone_mult ** this.milestonesPassed(total)
      * (1 + this.finished((b, n) => (b.kind === 'sector_output' && n === this.sectorOf(i) ? b.value : 0)))
      * (1 + this.finished(b => (b.kind === 'global_output' ? b.value : 0)))
      * (1 + this.finished(b => b.speed ?? 0))
      * (1 + this.crewed('output', i, w)) * (1 + this.crewed('speed', i, w))
      * (1 + this.managed('machine_output', i, w) + this.managed('sector_output', i, w));
  }
  /** The chance, each second, that machine i works at critical output. */
  critChance(i: number, w?: WhatIf): number {
    return Math.min(1, this.finished(b => b.crit ?? 0) + this.crewed('crit', i, w) + this.managed('sector_crit', i, w));
  }
  /** Coins a second from sales, without criticals. */
  sales(w?: WhatIf): number { return this.output(0, w) * this.data.tuning.screw_price; }

  /** What k more of machine i cost: coins, and units of the machine below. */
  price(i: number, k: number): Price {
    const m = this.data.machines[i], n = this.state.bought[i], off = 1 - Math.min(0.9, this.crewed('discount', i));
    const series = (base: number, g: number): number => (g === 1 ? base * k : base * g ** n * (g ** k - 1) / (g - 1));
    return {
      coins: Math.ceil(series(m.coins, m.coin_growth) * off - 1e-6),
      units: i ? Math.ceil(series(m.units, m.unit_growth) * off * (1 - Math.min(0.9, this.managed('sector_discount', i))) - 1e-6) : 0,
    };
  }
  canPay(i: number, p: Price): boolean { return this.state.coins >= p.coins && (!i || this.state.own[i - 1] >= p.units); }
  /** The most of machine i the player can pay for now. */
  affordable(i: number): number {
    let lo = 0, hi = 1;
    while (hi < 4096 && this.canPay(i, this.price(i, hi))) { lo = hi; hi *= 2; }
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (this.canPay(i, this.price(i, mid))) lo = mid; else hi = mid; }
    return lo;
  }
  /** How far a mission or a manager's condition has come. */
  progress(g: Goal): number {
    const s = this.state;
    switch (g.type) {
      case 'sold': return s.sold;
      case 'total': return s.total[this.machine(g.machine ?? '')] ?? 0;
      case 'hired': return s.hired.reduce((a, b) => a + b, 0);
      case 'taps': return s.taps;
      case 'crits': return s.crits;
      case 'sector': return s.done[g.goal - 1] ? g.goal : 0;
      default: throw new Error(`unknown goal type: ${g.type}`);
    }
  }
  /** A sector's missions as one share, 0 to 1. */
  sectorProgress(n: number): number {
    const m = this.data.sectors[n].missions;
    return m.reduce((a, g) => a + Math.min(1, this.progress(g) / g.goal), 0) / m.length;
  }
  hireCost(w: number): number { const k = this.data.workers[w]; return Math.ceil(k.cost * k.growth ** this.state.hired[w]); }
  /** Workers of a kind with no machine. */
  free(w: number): number { return this.state.hired[w] - this.state.crew.reduce((a, c) => a + c[w], 0); }
  /** The share of normal output the factory keeps while the game is closed. */
  awayShare(): number { return Math.min(1, this.data.tuning.away_share * (1 + this.finished(b => (b.kind === 'away' ? b.value : 0)))); }

  // ---- Commands: each returns whether it was done --------------------------------------------
  private deny(): false { this.events.push({ kind: 'denied' }); return false; }
  buy(i: number, k: number): boolean {
    const p = this.price(i, k);
    if (k < 1 || !this.state.unlocked[i] || !this.canPay(i, p)) return this.deny();
    this.state.coins -= p.coins;
    if (i) this.state.own[i - 1] -= p.units;
    this.state.bought[i] += k; this.obtain(i, k); this.events.push({ kind: 'buy', i, n: k });
    return true;
  }
  tap(): void {
    const n = this.data.tuning.tap_screws + this.output(0) * this.data.tuning.tap_share;
    this.state.taps++; this.sell(n); this.events.push({ kind: 'tap', n: n * this.data.tuning.screw_price });
  }
  /** Opens the next sector, once the last one open is complete. */
  openSector(): boolean {
    const s = this.state, next = this.data.sectors[s.open];
    if (!next || !s.done[s.open - 1] || s.coins < next.cost) return this.deny();
    s.coins -= next.cost; s.open++; this.events.push({ kind: 'sector_open', i: s.open - 1 });
    return true;
  }
  hire(w: number): boolean {
    const c = this.hireCost(w); if (this.state.coins < c) return this.deny();
    this.state.coins -= c; this.state.hired[w]++; this.events.push({ kind: 'hire', i: w });
    return true;
  }
  /** Whether this crew fits machine i: its slots, and the workers free or already there. */
  crewFits(i: number, crew: number[]): boolean {
    return crew.every((n, w) => n >= 0 && n <= this.data.workers[w].slots && n <= this.free(w) + this.state.crew[i][w]);
  }
  /** Sets machine i's whole crew and manager at once; a manager posted elsewhere moves here. */
  assign(i: number, crew: number[], manager: string | null): boolean {
    const s = this.state;
    if (!s.unlocked[i] || !this.crewFits(i, crew) || (manager !== null && !s.managers.includes(manager))) return this.deny();
    s.crew[i] = [...crew];
    if (manager) s.posted = s.posted.map(id => (id === manager ? null : id));
    s.posted[i] = manager; this.events.push({ kind: 'assign', i });
    return true;
  }

  // ---- Time -----------------------------------------------------------------------------------
  /** One step of play. */
  update(dt: number): void {
    this.state.t += dt; this.second += dt;
    if (this.second >= 1) { this.second -= 1; this.eachSecond(); }
    this.produce(dt, i => (this.critLeft[i] > 0 ? this.data.tuning.crit_mult : 1));
    this.critLeft.forEach((c, i) => { if (c > 0) this.critLeft[i] = Math.max(0, c - dt); });
    this.check();
  }
  /** The factory runs on while the game is closed, at a share of its output. Returns the coins earned. */
  away(seconds: number): number {
    const t = this.data.tuning, s = Math.max(0, Math.min(seconds, t.away_hours * 3600)), before = this.state.coins;
    const n = Math.min(1000, Math.ceil(s)), share = this.awayShare();
    for (let k = 0; k < n; k++) this.produce(s / n * share, i => 1 + this.critChance(i) * (t.crit_mult - 1));
    this.check(); this.events = this.events.filter(e => e.kind !== 'milestone');
    return this.state.coins - before;
  }

  private eachSecond(): void {
    this.state.own.forEach((n, i) => {
      if (n < 1 || this.critLeft[i] > 0) return;
      const chance = this.critChance(i);
      if (chance > 0 && this.rng() < chance) { this.critLeft[i] = this.data.tuning.crit_seconds; this.state.crits++; this.events.push({ kind: 'crit', i }); }
    });
    this.state.posted.forEach((id, i) => {
      const e = this.manager(id)?.effect; if (e?.kind !== 'auto_buy') return;
      const p = this.price(i, 1);
      if (p.coins <= this.state.coins * e.value && (!i || p.units <= this.state.own[i - 1] * e.value)) this.buy(i, 1);
    });
  }
  private produce(dt: number, boost: (i: number) => number): void { // from the top of the chain down
    for (let i = this.data.machines.length - 1; i >= 0; i--) {
      if (this.state.own[i] <= 0) continue;
      const made = this.output(i) * boost(i) * dt, spill = made * this.managed('cascade', i);
      if (i > 0) this.obtain(i - 1, made); else this.sell(made);
      if (spill > 0 && i > 1) this.obtain(i - 2, spill); else if (spill > 0 && i === 1) this.sell(spill);
    }
  }
  private sell(n: number): void { this.state.sold += n; this.state.coins += n * this.data.tuning.screw_price; }
  private obtain(i: number, n: number): void {
    const before = this.milestonesPassed(this.state.total[i]);
    this.state.own[i] += n; this.state.total[i] += n;
    if (this.milestonesPassed(this.state.total[i]) > before) this.events.push({ kind: 'milestone', i });
  }
  private check(): void {
    const s = this.state, d = this.data;
    d.machines.forEach((m, i) => {
      if (i && !s.unlocked[i] && this.sectorOf(i) < s.open && s.total[i - 1] >= m.unlock) {
        s.unlocked[i] = true; this.obtain(i, 1); this.events.push({ kind: 'unlock', i });
      }
    });
    const n = s.open - 1;
    if (!s.done[n] && d.sectors[n].missions.every(g => this.progress(g) >= g.goal)) {
      s.done[n] = true; this.events.push({ kind: 'sector_done', i: n });
      if (n === d.sectors.length - 1) { s.won = true; this.events.push({ kind: 'win' }); }
    }
    for (const m of d.managers) if (!s.managers.includes(m.id) && this.progress(m.source) >= m.source.goal) {
      s.managers.push(m.id); this.events.push({ kind: 'manager', id: m.id });
    }
  }
}
