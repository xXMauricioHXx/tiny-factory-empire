// The game's screens (design/game-brief.md): they read the factory, draw it, and turn clicks and
// keys into its commands. They never change its state themselves.
import type { Factory } from '../game/factory';
import type { Rarity } from '../game/data';
import { fmt, percent, span } from '../game/format';
import { Effects } from './effects';
import { C, HEAD, type Icon, type Painter, type Skin } from './painter';
import type { Sound } from './sound';
import { RARITY, T, bonusText, goalText, managerText, workerText } from './strings';

export type SceneName = 'title' | 'play' | 'pause' | 'results';
export type View = 'production' | 'crew' | 'managers' | 'sectors';
const VIEWS: View[] = ['production', 'crew', 'managers', 'sectors'];
const VIEW_KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR'];
const BUY_KEYS = ['Digit1', 'Digit2']; // the machines of the sector shown, lowest first
const AMOUNTS = [1, 10, 0]; // 0 buys all it can
const ROW = 268, CARD = 260, BOTTOM = 1740;
/** The machine cards: two of them and the belt fill the list. */
const TALL_ROW = 485, TALL_CARD = 477, SECTOR_TABS = 566;
/** Where each view's list begins; it ends at BOTTOM. */
const TOP: Record<View, number> = { production: 668, crew: 668, managers: 300, sectors: 130 };

interface Button { x: number; y: number; w: number; h: number; act(): void; /** Acts as the finger goes down. */ quick?: boolean }
interface Modal { draw(): void; enter?: () => void }
/** What the screens ask of the page around them. */
export interface Shell { hasSave(): boolean; start(fresh: boolean): void }

export class Screens {
  scene: SceneName = 'title';
  view: View = 'production';
  /** The sector whose machines are shown. */
  sector = 0;
  readonly log: string[] = [];
  private buttons: Button[] = [];
  private focus = -1;
  private modal: Modal | null = null;
  private amount = 0;
  /** How far the list of managers has scrolled; everything else fits. */
  private scroll = 0;
  private shownCoins = 0;
  private clock = 0;
  private effects: Effects;

  constructor(private f: Factory, private readonly p: Painter, private readonly sound: Sound, private readonly shell: Shell, private readonly calm: boolean) {
    this.effects = new Effects(f.data.machines.length, calm);
  }

  /** Shows another factory: a new one or a loaded one. */
  show(f: Factory): void {
    this.f = f; this.scene = 'play'; this.view = 'production'; this.modal = null; this.focus = -1; this.amount = 0;
    this.effects = new Effects(f.data.machines.length, this.calm); this.shownCoins = f.state.coins;
    this.scroll = 0; this.sector = f.state.open - 1;
  }
  /** Tells what the factory earned while the game was closed. */
  showAway(seconds: number, coins: number): void {
    this.effects.clear(); this.shownCoins = this.f.state.coins;
    const close = (): void => { this.close(); this.sound.play('milestone'); };
    this.dialog(T.awayTitle, T.awayLines(seconds, coins), () => this.button(290, 1060, 500, 120, 'green', T.collect, close), close);
  }

  // ---- Input ------------------------------------------------------------------------------
  /** A finger or the mouse went down: true when a button already used it. */
  down(x: number, y: number): boolean { const b = this.at(x, y); if (!b?.quick) return false; b.act(); return true; }
  /** It came up without dragging. */
  click(x: number, y: number): void { this.focus = -1; const b = this.at(x, y); if (b && !b.quick) b.act(); }
  /** It dragged, or the wheel turned; dy is in the game's own pixels. */
  drag(dy: number): void {
    if (this.scene !== 'play' || this.modal || this.view !== 'managers') return;
    const height = Math.ceil(this.f.data.managers.length / 2) * ROW;
    this.scroll = Math.max(0, Math.min(height - (BOTTOM - TOP.managers), this.scroll - dy));
  }
  /** One step of play and of the keys. */
  update(dt: number, pressed: (code: string) => boolean): void {
    this.clock += dt; this.effects.update(dt);
    if (pressed('KeyM')) this.sound.toggle();
    if (pressed('Tab') && this.buttons.length) this.focus = (this.focus + 1) % this.buttons.length;
    const enter = pressed('Enter');
    if (enter && this.focus >= 0 && this.buttons[this.focus]) { this.buttons[this.focus].act(); return; }
    const leave = pressed('Escape') || pressed('KeyP');
    if (this.modal) { if (leave) this.close(); else if (enter) this.modal.enter?.(); return; }
    if (this.scene === 'title') { if (enter) this.shell.start(!this.shell.hasSave()); return; }
    if (this.scene !== 'play') { if (enter || leave) this.go('play'); return; }
    if (leave) { this.go('pause'); return; }
    if (pressed('Space')) this.f.tap();
    if (pressed('KeyB')) this.amount = (this.amount + 1) % AMOUNTS.length;
    if (pressed('ArrowUp')) this.drag(ROW);
    if (pressed('ArrowDown')) this.drag(-ROW);
    if (pressed('ArrowLeft') && this.sector > 0) this.lookSector(this.sector - 1);
    if (pressed('ArrowRight') && this.sector < this.f.data.sectors.length - 1) this.lookSector(this.sector + 1);
    VIEW_KEYS.forEach((k, i) => { if (pressed(k)) this.look(VIEWS[i]); });
    if (enter && this.canOpen()) this.f.openSector();
    this.shown().forEach((i, k) => { if (pressed(BUY_KEYS[k])) this.f.buy(i, this.buying(i)); });
    this.f.update(dt); this.react();
    if (this.view === 'production') for (const i of this.shown()) if (this.f.state.unlocked[i] && this.effects.drips(i, this.f.output(i), dt)) this.effects.fall(this.made(i), 160, this.rowY(i) + 180, TALL_ROW - 50);
    const c = this.f.state.coins; this.shownCoins += (c - this.shownCoins) * Math.min(1, dt * 10);
    if (Math.abs(c - this.shownCoins) < 0.5) this.shownCoins = c;
  }

  private at(x: number, y: number): Button | undefined { return this.buttons.findLast(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h); }
  private go(s: SceneName): void { this.scene = s; this.focus = -1; this.sound.play('click'); }
  private look(v: View): void { this.view = v; this.focus = -1; this.effects.clear(); this.sound.play('click'); }
  private lookSector(n: number): void { this.sector = n; this.focus = -1; this.effects.clear(); this.sound.play('click'); }
  private close(): void { this.modal = null; this.focus = -1; }

  /** Turns what happened in the factory into sound, words and light. */
  private react(): void {
    const { data, state } = this.f;
    for (const e of this.f.events.splice(0)) {
      const i = e.i ?? 0, y = this.rowY(i), seen = this.view === 'production' && this.f.sectorOf(i) === this.sector; // e.i is a machine wherever seen is read
      this.log.push(`${e.kind} ${e.id ?? e.i ?? ''}`.trim());
      if (e.kind === 'buy') { this.effects.bounce(i); this.sound.play('buy'); if (seen) this.effects.word(`+${fmt(e.n ?? 0)}`, 160, y + 60, C.green); }
      else if (e.kind === 'tap') { this.effects.bounce(0); this.sound.play('tap'); if (seen) { this.effects.word(`+${fmt(e.n ?? 0)}`, 110 + state.taps * 37 % 100, y + 40, C.gold); this.effects.fall('screw', 160, y + 180, TALL_ROW - 50); } }
      else if (e.kind === 'milestone') { this.sound.play('milestone'); this.effects.say(T.sayMilestone(cap(data.machines[i].plural), data.tuning.milestone_mult)); if (seen) this.effects.burst(160, y + 134); }
      else if (e.kind === 'unlock') { this.sound.play('fanfare'); this.effects.bounce(i); this.effects.say(T.sayUnlock(data.machines[i].name, data.machines[i - 1].plural)); }
      else if (e.kind === 'sector_done') { this.sound.play('fanfare'); this.effects.say(T.saySector(data.sectors[i].name)); }
      else if (e.kind === 'sector_open') { this.sound.play('fanfare'); this.effects.say(T.saySectorOpen(data.sectors[i].name)); this.view = 'production'; this.effects.clear(); this.sector = i; }
      else if (e.kind === 'manager') { const m = this.f.manager(e.id)!; this.sound.play('fanfare'); this.effects.say(T.sayManager(m.name, m.rarity)); }
      else if (e.kind === 'crit') { if (seen) this.sound.play('crit'); }
      else if (e.kind === 'hire') this.sound.play('buy');
      else if (e.kind === 'assign') this.sound.play('click');
      else if (e.kind === 'denied') this.sound.play('denied');
      else if (e.kind === 'win') this.scene = 'results';
    }
    this.log.splice(0, this.log.length - 200);
  }

  // ---- Drawing: buttons are listed as they are drawn, so what is seen is what is pressed ------
  draw(): void {
    const { p } = this; p.begin(); this.buttons = []; p.floor();
    if (this.scene === 'title') this.drawTitle(); else this.drawPlay();
    if (this.scene === 'pause') this.drawPause();
    if (this.scene === 'results') this.drawResults();
    if (this.modal) { this.shade(); this.modal.draw(); }
    const b = this.buttons[this.focus];
    if (b) for (const [x, y, w, h] of [[b.x, b.y, b.w, 6], [b.x, b.y + b.h - 6, b.w, 6], [b.x, b.y, 6, b.h], [b.x + b.w - 6, b.y, 6, b.h]]) p.fill(x, y, w, h, 0xffffff);
    p.end();
  }
  private button(x: number, y: number, w: number, h: number, skin: Skin, label: string, act: () => void, icon?: Icon): void {
    this.p.plate(x, y, w, h, skin);
    if (icon) this.p.icon(icon, x + w / 2, y + h / 2);
    else if (label) this.p.text(label, x + w / 2, y + h / 2, h > 100 ? 44 : 36, C.white, { align: 'center', font: HEAD, max: w - 36 });
    this.buttons.push({ x, y, w, h, act });
  }
  /** Dims what is drawn so far and takes its buttons away. */
  private shade(): void { this.buttons = []; this.p.fill(0, 0, 1080, 1920, 0x030916, 0.84); }
  /** A price, drawn leftwards from right; returns where it began. */
  private cost(key: string, right: number, y: number, v: number, ok: boolean): number {
    const w = this.p.text(fmt(v), right, y, 38, ok ? C.white : C.pale, { align: 'right', font: HEAD });
    this.p.sprite(key, right - w - 32, y, 54); return right - w - 66;
  }
  private dialog(title: string, lines: string[], buttons: () => void, enter?: () => void): void {
    this.focus = -1;
    this.modal = { enter, draw: () => {
      this.p.plate(90, 740, 900, 480, 'navy', true); this.p.text(title, 540, 830, 56, C.white, { align: 'center', font: HEAD, max: 800 });
      lines.forEach((l, k) => this.p.text(l, 540, 920 + k * 60, 44, C.soft, { align: 'center', max: 800 })); buttons();
    } };
  }
  private askNew(): void { // Enter does not erase: only the button does
    this.dialog(T.eraseTitle, T.eraseLines, () => {
      this.button(130, 1060, 390, 120, 'red', T.erase, () => this.shell.start(true)); this.button(560, 1060, 390, 120, 'blue', T.keep, () => this.close());
    });
  }

  private drawTitle(): void {
    const { p } = this, lean = this.calm ? 0 : Math.sin(this.clock * 2) * 8, saved = this.shell.hasSave();
    p.text(T.title[0], 540, 230, 116, C.white, { align: 'center', font: HEAD, max: 980 }); p.text(T.title[1], 540, 370, 150, C.gold, { align: 'center', font: HEAD });
    p.sprite('machine_antimatter', 270, 620 + lean, 270); p.sprite('machine_robot', 540, 590 - lean, 270); p.sprite('machine_rocket', 810, 620 + lean, 270); p.sprite('machine_press', 540, 850, 340);
    T.pitch.forEach((s, k) => p.text(s, 540, 1090 + k * 62, 52, k ? C.gold : C.white, { align: 'center', max: 1000 }));
    T.help.forEach((s, k) => p.text(s, 540, 1240 + k * 54, 42, C.soft, { align: 'center', max: 1000 }));
    this.button(240, 1450, 600, 150, 'green', saved ? T.resume : T.start, () => this.shell.start(!saved));
    if (saved) this.button(290, 1630, 500, 110, 'blue', T.fresh, () => this.askNew()); else p.text(T.orEnter, 540, 1660, 40, C.soft, { align: 'center' });
  }
  private drawPause(): void {
    this.shade(); this.p.text(T.pause, 540, 780, 110, C.white, { align: 'center', font: HEAD });
    this.button(240, 900, 600, 130, 'green', T.back, () => this.go('play')); this.button(240, 1060, 600, 110, 'blue', T.restart, () => this.askNew());
  }
  private drawResults(): void {
    const { p } = this, { state, data } = this.f; this.shade(); p.plate(90, 420, 900, 1130, 'navy', true);
    p.text(T.wonTitle, 540, 530, 84, C.gold, { align: 'center', font: HEAD, max: 820 }); p.text(T.wonLine, 540, 620, 48, C.white, { align: 'center', max: 820 });
    [2, 5, 8, 11].forEach((m, i) => p.sprite(data.machines[m].art, 210 + i * 220, 760, 190));
    const values = [span(state.t), fmt(state.sold), fmt(this.f.sales(), true), T.managersCount(state.managers.length, data.managers.length)];
    T.stats.forEach((s, k) => { p.text(s, 170, 920 + k * 70, 46, C.soft); p.text(values[k], 910, 920 + k * 70, 44, C.white, { align: 'right', font: HEAD }); });
    this.button(190, 1230, 700, 130, 'green', T.goOn, () => this.go('play')); this.button(240, 1390, 600, 110, 'blue', T.fresh, () => this.askNew());
  }

  private drawPlay(): void {
    const { p } = this, top = TOP[this.view];
    if (this.view === 'production') this.drawChain(); else if (this.view === 'crew') this.drawCrew(); else if (this.view === 'managers') this.drawManagers(); else this.drawSectors();
    // The panels cover what scrolled past the list, and only the part of a button still seen can be pressed.
    this.buttons = this.buttons.flatMap(b => { const y = Math.max(b.y, top), h = Math.min(b.y + b.h, BOTTOM) - y; return h > 24 ? [{ ...b, y, h }] : []; });
    p.floor(0, top - 6); p.floor(BOTTOM, 1920);
    p.plate(24, 24, 808, 92, 'navy'); p.sprite('coin', 78, 70, 66);
    p.text(fmt(this.shownCoins), 124, 70, 50, C.white, { font: HEAD, max: 320 }); p.text(T.coinsRate(this.f.sales()), 806, 70, 42, C.gold, { align: 'right', max: 350 });
    this.button(846, 24, 100, 92, 'navy', '', () => this.sound.toggle(), this.sound.muted ? 'muted' : 'speaker');
    this.button(958, 24, 100, 92, 'navy', '', () => this.go('pause'), 'pause');
    if (this.view === 'production') { this.drawSectorPanel(); this.drawAmounts(); }
    else if (this.view === 'crew') this.drawHiring(); else if (this.view === 'managers') this.drawManagersHead();
    if (this.view === 'production' || this.view === 'crew') this.drawSectorTabs();
    VIEWS.forEach((v, i) => {
      const x = 24 + i * 260; this.button(x, 1756, 252, 144, this.view === v ? 'blue' : 'navy', '', () => this.look(v));
      if (v === 'production') p.sprite('machine_cutter', x + 126, 1804, 84); else if (v === 'sectors') p.sprite('box', x + 126, 1804, 76);
      else p.frame(x + 126, 1804, 42, 'live', v === 'crew' ? 'worker_operator' : 'manager');
      p.text(T.tabs[i], x + 126, 1868, 32, C.white, { align: 'center', font: HEAD, max: 226 });
      if (v === 'managers' && this.f.state.managers.some(m => !this.f.state.posted.includes(m))) { p.fill(x + 200, 1772, 24, 24, 0xffc83a); }
    });
    this.effects.drawToast(p, 128); // over the panel's title: no button is there on any view
  }

  // The chain -------------------------------------------------------------------------------
  /** The machines of the sector shown, lowest first. */
  private shown(): number[] { return this.f.data.sectors[this.sector].machines.map(id => this.f.machine(id)); }
  /** Where machine i's card is in its sector; the higher machine is on top. */
  private rowY(i: number): number { const m = this.f.data.sectors[this.f.sectorOf(i)].machines; return TOP.production + (m.length - 1 - m.indexOf(this.f.data.machines[i].id)) * TALL_ROW; }
  private made(i: number): string { return i ? this.f.data.machines[i - 1].art : 'screw'; }
  private buying(i: number): number { return AMOUNTS[this.amount] || Math.max(1, this.f.affordable(i)); }
  private canOpen(): boolean { return this.f.state.open < this.f.data.sectors.length && this.f.state.done[this.f.state.open - 1]; }

  private drawSectorTabs(): void {
    const { p, f } = this;
    f.data.sectors.forEach((x, n) => {
      const bx = 24 + n * 173, open = n < f.state.open, here = n === this.sector, y = SECTOR_TABS;
      this.button(bx, y, 167, 90, here ? 'blue' : open ? 'navy' : 'grey', '', () => this.lookSector(n));
      p.text(`${n + 1}`, bx + 42, y + 45, 44, open || here ? C.white : C.grey, { align: 'center', font: HEAD });
      if (open) p.sprite(f.data.machines[f.machine(x.machines[0])].art, bx + 106, y + 44, 72); else p.sprite('lock', bx + 106, y + 44, 54);
      if (n === f.state.open && this.canOpen()) p.fill(bx + 136, y + 14, 20, 20, 0xffc83a);
    });
  }
  private drawChain(): void {
    for (const i of this.shown().reverse()) this.drawCard(i);
    const y = TOP.production + 2 * TALL_ROW; if (this.sector) this.drawFeed(y); else this.drawBelt(y);
    this.effects.draw(this.p, 0);
    if (!this.sector && this.f.state.taps < 5) { const k = this.calm ? 0 : Math.sin(this.clock * 6) * 6, ty = this.rowY(0); this.p.plate(48, ty - 26 + k, 224, 64, 'gold'); this.p.text(T.tapHere, 160, ty + 6 + k, 38, C.ink, { align: 'center' }); }
  }
  /** Where this sector's machines go: the top machine of the sector below, one press away. */
  private drawFeed(y: number): void {
    const { p, f } = this, i = this.shown()[0] - 1, m = f.data.machines[i];
    this.button(24, y, 1032, 100, 'inset', '', () => this.lookSector(this.sector - 1)); p.sprite(m.art, 160, y + 50, 86); p.icon('down', 60, y + 50);
    p.text(T.feeds(m.name), 230, y + 50, 38, C.soft, { max: 560 }); p.text(T.have(f.state.own[i]), 1016, y + 50, 38, C.white, { align: 'right', font: HEAD, max: 230 });
  }
  /** The left of a machine's card, the same in the chain and in the crew list; false when locked. */
  private cardBase(i: number, y: number): boolean {
    const { p, f } = this, m = f.data.machines[i], on = f.state.unlocked[i];
    p.plate(24, y, 1032, TALL_CARD, on ? 'navy' : 'grey', true); p.frame(160, y + 134, 112, !on ? 'off' : f.critLeft[i] > 0 ? 'critical' : 'live');
    if (!on) { p.sprite(m.art, 160, y + 134, 160, 0, 0.35); p.sprite('lock', 160, y + 140, 96); p.text(m.name, 300, y + 62, 46, C.grey, { font: HEAD, max: 700 }); return false; }
    p.sprite(m.art, 160, y + 128, 170 * (1 + this.effects.pulse[i] * 0.14));
    const boss = f.manager(f.state.posted[i]); if (boss) p.frame(72, y + 62, 42, boss.rarity, 'manager');
    p.text(m.name, 296, y + 42, 38, C.white, { font: HEAD, max: 480 });
    p.text(T.each(f.output(i)), 1016, y + 42, 42, C.gold, { align: 'right', max: 160 }); p.sprite(this.made(i), 820, y + 42, 56);
    return true;
  }
  private drawCard(i: number): void {
    const { p, f } = this, { machines, sectors, tuning } = f.data, s = f.state, y = this.rowY(i);
    if (!this.cardBase(i, y)) {
      const sector = f.sectorOf(i);
      if (sector >= s.open) { p.text(T.opensWith(sectors[sector].name), 300, y + 126, 42, C.gold, { max: 700 }); p.text(T.finishFirst, 300, y + 182, 36, C.grey, { max: 700 }); return; }
      const need = machines[i].unlock, got = s.total[i - 1];
      p.text(T.need(need, machines[i - 1].plural), 300, y + 122, 40, C.gold, { max: 700 });
      p.bar(296, y + 158, 730, 52, got / need, 'gold'); p.text(T.of(got, need), 661, y + 184, 34, C.white, { align: 'center', font: HEAD });
      return;
    }
    p.plate(76, y + 212, 168, 60, 'blue'); p.text(fmt(s.own[i]), 160, y + 242, 38, C.white, { align: 'center', font: HEAD, max: 140 });
    if (f.critLeft[i] > 0) p.text(T.critical, 160, y + 24, 32, C.gold, { align: 'center', font: HEAD });
    const next = f.nextMilestone(s.total[i]); p.bar(290, y + 70, 746, 42, next ? s.total[i] / next : 1, 'green');
    p.text(next ? T.milestone(s.total[i], next, tuning.milestone_mult) : T.allMilestones, 663, y + 91, 30, C.white, { align: 'center', max: 700 });
    const n = this.buying(i), price = f.price(i, n), ok = f.canPay(i, price), x = 300, ey = y + 136;
    if (!i) p.text(T.effectSales(f.sales(), f.sales({ own: s.own[0] + n, total: s.total[0] + n })), x, ey, 34, C.green, { max: 720 });
    else { // what buying does to the machine below, before it is done
      const now = f.output(i - 1), then = f.output(i - 1, { own: Math.max(0, s.own[i - 1] - price.units) }), rate = f.output(i, { own: s.own[i] + n, total: s.total[i] + n });
      const w = p.text(i === 1 ? T.effectSales(now * tuning.screw_price, then * tuning.screw_price) : T.effectMade(cap(machines[i - 2].plural), now, then), x, ey, 34, C.red, { max: 480 });
      p.text(T.refill(price.units / rate), x + w + 24, ey, 34, C.green, { max: 1026 - x - w - 24 });
    }
    this.button(290, y + 164, 746, 120, ok ? 'green' : 'off', '', () => f.buy(i, this.buying(i)));
    p.text(T.buy(n), 316, y + 224, 34, C.white, { font: HEAD, max: 300 });
    const left = this.cost('coin', 1012, y + 224, price.coins, s.coins >= price.coins); if (i) this.cost(machines[i - 1].art, left - 20, y + 224, price.units, s.own[i - 1] >= price.units);
    this.drawPosts(i, y + 304);
    if (!i) this.buttons.push({ x: 40, y: y + 8, w: 240, h: 274, quick: true, act: () => f.tap() });
  }
  /** Who works on machine i, along the foot of its card; pressing goes to where that is changed. */
  private drawPosts(i: number, y: number): void {
    const { p, f } = this, boss = f.manager(f.state.posted[i]);
    f.data.workers.forEach((w, k) => {
      const x = 44 + k * 180, n = f.state.crew[i][k]; this.button(x, y, 172, 152, 'inset', '', () => this.look('crew'));
      p.frame(x + 86, y + 54, 42, n ? 'live' : 'off', w.art, n ? 1 : 0.5); p.text(`${n}/${w.slots}`, x + 86, y + 122, 34, n ? C.white : C.grey, { align: 'center', font: HEAD });
    });
    this.button(764, y, 272, 152, 'inset', '', () => this.look('managers'));
    p.frame(900, y + 54, 42, boss?.rarity ?? 'off', 'manager', boss ? 1 : 0.4); p.text(boss?.name ?? T.noManager, 900, y + 122, 32, boss ? C.white : C.grey, { align: 'center', max: 244 });
  }
  private drawBelt(y: number): void {
    const { p } = this, move = this.calm ? 0 : this.f.state.t * 90; p.plate(24, y, 1032, 100, 'inset'); p.fill(40, y + 44, 740, 34, 0x2b3342);
    for (let x = 44 + move % 60; x < 764; x += 60) p.fill(x, y + 44, 14, 34, 0x434e62);
    const gap = 240 - Math.min(1, this.f.output(0) / 40) * 160; for (let x = 60 + move % gap; x < 770; x += gap) p.sprite('screw', x, y + 42, 44, 1.2);
    p.sprite('box', 800, y + 48, 88); T.sale.forEach((s, k) => p.text(s, 856, y + 34 + k * 32, 32, C.soft));
  }
  private drawAmounts(): void {
    const { p } = this;
    p.text(T.buyEach, 432, 508, 40, C.soft, { align: 'right' });
    T.modes.forEach((s, k) => this.button(446 + k * 204, 464, 196, 88, this.amount === k ? 'green' : 'navy', s, () => { this.amount = k; this.sound.play('click'); }));
  }
  private drawSectorPanel(): void {
    const { p, f } = this, { state, data } = f, n = this.sector, sector = data.sectors[n], open = n < state.open;
    p.plate(24, 130, 1032, 322, 'navy', true); p.text(sector.name.toUpperCase(), 60, 182, 48, open ? C.white : C.grey, { font: HEAD, max: 760 }); p.text(T.sectorN(n + 1), 1010, 182, 42, C.gold, { align: 'right' });
    const share = open ? f.sectorProgress(n) : 0; p.bar(56, 220, 968, 50, share, 'gold'); p.text(open ? percent(Math.floor(share * 100) / 100) : T.locked, 540, 245, 34, C.white, { align: 'center', font: HEAD });
    if (this.canOpen() && (n === state.open || n === state.open - 1)) {
      const next = data.sectors[state.open], ok = state.coins >= next.cost; p.text(T.sectorReady, 540, 300, 36, C.green, { align: 'center', max: 940 });
      this.button(60, 326, 960, 112, ok ? 'green' : 'off', '', () => f.openSector()); p.text(`${T.open}: ${next.name}`, 96, 382, 40, C.white, { font: HEAD, max: 620 }); this.cost('coin', 980, 382, next.cost, ok);
      return;
    }
    if (!open || state.done[n]) {
      p.text(open ? (state.open === data.sectors.length && state.done.every(Boolean) ? T.allDone : T.saySector(sector.name)) : T.finish(data.sectors[n - 1].name), 540, 326, 42, open ? C.green : C.gold, { align: 'center', max: 940 });
      p.text(bonusText(sector.bonus), 540, 392, 38, C.soft, { align: 'center', max: 940 }); return;
    }
    sector.missions.forEach((m, k) => {
      const x = 56 + k * 326, got = f.progress(m), ok = got >= m.goal; p.plate(x, 284, 316, 152, 'inset');
      if (m.type === 'hired') p.frame(x + 58, 338, 44, 'live', 'worker_operator'); else p.sprite(m.machine ? data.machines[f.machine(m.machine)].art : 'screw', x + 58, 338, 82);
      p.text(goalText(m, data), x + 108, 320, 32, C.white, { max: 196 }); p.text(ok ? T.missionDone : T.of(got, m.goal), x + 108, 360, 32, ok ? C.green : C.soft, { max: 196 });
      p.bar(x + 16, 390, 284, 34, got / m.goal, 'green');
    });
  }

  // The crew ---------------------------------------------------------------------------------
  private drawHiring(): void {
    const { p, f } = this;
    f.data.workers.forEach((w, k) => {
      const x = 24 + (k % 2) * 520, y = 130 + (k >> 1) * 214, c = f.hireCost(k), ok = f.state.coins >= c; p.plate(x, y, 512, 206, 'navy');
      p.frame(x + 72, y + 64, 50, 'live', w.art); p.text(w.plural, x + 136, y + 36, 34, C.white, { font: HEAD, max: 356 });
      p.text(workerText(w), x + 136, y + 74, 32, C.soft, { max: 356 }); p.text(T.free(f.free(k), f.state.hired[k]), x + 136, y + 108, 32, C.gold, { max: 356 });
      this.button(x + 16, y + 126, 480, 70, ok ? 'green' : 'off', '', () => f.hire(k)); p.text(T.hire, x + 40, y + 161, 30, C.white, { font: HEAD, max: 190 }); this.cost('coin', x + 474, y + 161, c, ok);
    });
  }
  private drawCrew(): void {
    const { p, f } = this;
    for (const i of this.shown().reverse()) {
      const y = this.rowY(i);
      if (!this.cardBase(i, y)) { p.text(T.lockedYet, 300, y + 130, 40, C.grey); continue; }
      const boss = f.manager(f.state.posted[i]);
      p.text(boss ? T.managerIs(boss.name) : T.noManager, 296, y + 104, 38, C.soft, { max: 720 }); p.text(T.critChance(percent(f.critChance(i))), 296, y + 156, 38, C.soft, { max: 720 }); p.text(T.have(f.state.own[i]), 296, y + 208, 38, C.soft);
      f.data.workers.forEach((w, k) => {
        const x = 44 + k * 250, n = f.state.crew[i][k], can = n < w.slots && f.free(k) > 0;
        const change = (d: number): void => { f.assign(i, f.state.crew[i].map((c, j) => (j === k ? c + d : c)), f.state.posted[i]); };
        this.button(x, y + 262, 242, 108, can ? 'green' : 'off', '', () => change(1)); p.frame(x + 60, y + 316, 42, 'live', w.art);
        p.text(`${n}/${w.slots}`, x + 144, y + 316, 40, C.white, { align: 'center', font: HEAD, max: 84 }); p.icon('plus', x + 208, y + 316, 50);
        this.button(x, y + 378, 242, 84, n ? 'red' : 'off', '', () => change(-1), 'minus');
      });
    }
  }

  // The managers -----------------------------------------------------------------------------
  private drawManagersHead(): void {
    const { p } = this; p.plate(24, 130, 1032, 156, 'navy', true); p.text(T.managersTitle, 60, 172, 42, C.white, { font: HEAD });
    p.text(T.managersCount(this.f.state.managers.length, this.f.data.managers.length), 1010, 172, 42, C.gold, { align: 'right' });
    T.managersHelp.forEach((s, k) => p.text(s, 60, 216 + k * 38, 34, C.soft, { max: 960 }));
  }
  private drawManagers(): void {
    const { p, f } = this, s = f.state;
    f.data.managers.forEach((m, k) => {
      const x = 24 + (k % 2) * 520, y = TOP.managers + (k >> 1) * ROW - this.scroll; if (y + CARD <= TOP.managers || y >= BOTTOM) return;
      const have = s.managers.includes(m.id), at = s.posted.indexOf(m.id); p.plate(x, y, 512, CARD, have ? 'navy' : 'grey');
      p.frame(x + 86, y + 84, 66, have ? m.rarity : 'off', 'manager', have ? 1 : 0.4); if (!have) p.sprite('lock', x + 86, y + 88, 62);
      p.text(m.name, x + 164, y + 38, 34, have ? C.white : C.grey, { font: HEAD, max: 330 }); p.text(RARITY[m.rarity], x + 164, y + 76, 34, colourOf(m.rarity));
      p.text(managerText(m), x + 164, y + 132, 32, C.soft, { wrap: 334 });
      if (have) { p.text(at < 0 ? T.idle : T.worksAt(f.data.machines[at].name), x + 256, y + 216, 34, at < 0 ? C.gold : C.green, { align: 'center', max: 470 }); this.buttons.push({ x, y, w: 512, h: CARD, act: () => this.choose(m.id) }); }
      else {
        const got = f.progress(m.source); p.text(goalText(m.source, f.data), x + 24, y + 196, 32, C.gold, { max: m.source.type === 'sector' ? 470 : 280 });
        if (m.source.type !== 'sector') { p.text(T.of(got, m.source.goal), x + 488, y + 196, 32, C.white, { align: 'right', max: 180 }); p.bar(x + 20, y + 216, 472, 32, got / m.source.goal, 'gold'); }
      }
    });
  }
  private choose(id: string): void {
    const { p, f } = this, m = f.manager(id)!; this.focus = -1; this.sound.play('click');
    this.modal = { draw: () => {
      p.plate(40, 330, 1000, 1290, 'navy', true); p.text(T.choose(m.name), 540, 400, 48, C.white, { align: 'center', font: HEAD, max: 880 }); p.text(managerText(m), 540, 462, 38, colourOf(m.rarity), { align: 'center', max: 900 });
      f.data.machines.forEach((x, i) => {
        const bx = 70 + (i % 4) * 238, by = 510 + (i >> 2) * 310, on = f.state.unlocked[i], boss = f.manager(f.state.posted[i]);
        if (on) this.button(bx, by, 226, 296, boss?.id === id ? 'blue' : 'inset', '', () => { f.assign(i, f.state.crew[i], id); this.close(); }); else p.plate(bx, by, 226, 296, 'grey');
        p.sprite(x.art, bx + 113, by + 104, 160, 0, on ? 1 : 0.3); if (!on) p.sprite('lock', bx + 113, by + 104, 80);
        p.text(x.name, bx + 113, by + 236, 32, on ? C.white : C.grey, { align: 'center', wrap: 200 }); if (boss) p.frame(bx + 186, by + 44, 34, boss.rarity, 'manager');
      });
      const at = f.state.posted.indexOf(id);
      if (at >= 0) this.button(110, 1470, 410, 110, 'red', T.remove, () => { f.assign(at, f.state.crew[at], null); this.close(); });
      this.button(at >= 0 ? 560 : 335, 1470, 410, 110, 'blue', T.cancel, () => this.close());
    } };
  }

  // The sectors ------------------------------------------------------------------------------
  private drawSectors(): void {
    const { p, f } = this, s = f.state;
    f.data.sectors.forEach((x, n) => {
      const y = TOP.sectors + n * ROW;
      const on = n < s.open, next = n === s.open && this.canOpen(); p.plate(24, y, 1032, CARD, on || next ? 'navy' : 'grey', true);
      x.machines.forEach((id, k) => { const i = f.machine(id); p.frame(130 + k * 176, y + 116, 82, on ? 'live' : 'off'); p.sprite(f.data.machines[i].art, 130 + k * 176, y + 112, 124, 0, on ? 1 : 0.4); });
      p.text(`${n + 1}. ${x.name}`, 410, y + 46, 38, on || next ? C.white : C.grey, { font: HEAD, max: 610 }); p.text(bonusText(x.bonus), 410, y + 100, 34, s.done[n] ? C.green : C.soft, { max: 610 });
      if (s.done[n]) p.text(T.complete, 410, y + 184, 44, C.green, { font: HEAD });
      else if (on) { p.bar(404, y + 156, 620, 54, f.sectorProgress(n), 'gold'); p.text(`${T.current} ${percent(Math.floor(f.sectorProgress(n) * 100) / 100)}`, 714, y + 182, 30, C.white, { align: 'center', font: HEAD }); }
      else if (next) { const ok = s.coins >= x.cost; this.button(404, y + 142, 620, 96, ok ? 'green' : 'off', '', () => f.openSector()); p.text(T.open, 436, y + 190, 38, C.white, { font: HEAD }); this.cost('coin', 996, y + 190, x.cost, ok); }
      else { p.text(T.locked, 410, y + 184, 38, C.grey, { font: HEAD }); this.cost('coin', 1010, y + 184, x.cost, true); }
    });
  }
}

function cap(s: string): string { return s[0].toUpperCase() + s.slice(1); }
function colourOf(r: Rarity): string { return { common: C.white, rare: C.soft, epic: '#dda8ff', legendary: C.gold }[r]; }
