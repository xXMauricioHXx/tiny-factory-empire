// The page: loads the art, starts Phaser, and joins input, time and the save to the screens. The
// rules are in game/, the screens in ui/, and what the checks drive is in hook.ts. With
// ?manual=1 Phaser's loop sleeps, and window.game.step() moves it one step at a time.
import * as Phaser from 'phaser';
import headFont from '../assets/fonts/archivo_black.ttf?url';
import bodyFont from '../assets/fonts/barlow_condensed_bold.ttf?url';
import { DEFAULT_SEED, loadData } from './game/data';
import { Factory } from './game/factory';
import { makeRng } from './game/rng';
import { decode, encode } from './game/save';
import { clock, install, manual, params, seedFrom } from './hook';
import { BODY, HEAD, Painter } from './ui/painter';
import { Screens } from './ui/screens';
import { Sound } from './ui/sound';

const W = 1080, H = 1920, STEP = 1 / 60;
const DRAG = 12; // a finger that moves less than this, in screen pixels, is a tap
const AWAY_NOTICE = 60; // seconds away before the game says so
const SAVE_KEY = 'tiny-factory-empire';
const keeps = !manual || params.get('save') === '1'; // a check touches the save only when it asks to

const art = Object.entries(import.meta.glob<string>('../assets/art/*.png', { eager: true, query: '?url', import: 'default' }))
  .map(([path, url]) => [path.split('/').pop()!.replace('.png', ''), url] as const);
const data = loadData(), sound = new Sound(data.tuning.volume);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const newFactory = (): Factory => new Factory(data, makeRng(seedFrom(DEFAULT_SEED)));
let factory = newFactory(), screens: Screens;

// ---- The save: this browser only; a private window may refuse it, and play goes on ---------
const stored = () => { if (!keeps) return null; try { return decode(localStorage.getItem(SAVE_KEY), data); } catch { return null; } };
function store(): void { if (keeps && screens && screens.scene !== 'title') try { localStorage.setItem(SAVE_KEY, encode(factory.state, Date.now())); } catch { /* unsaved */ } }
function wasAway(since: number): void {
  const seconds = Math.max(0, (Date.now() - since) / 1000), coins = factory.away(seconds);
  if (seconds > AWAY_NOTICE) screens.showAway(Math.min(seconds, data.tuning.away_hours * 3600), coins);
}
function start(fresh: boolean): void {
  const save = fresh ? null : stored(); factory = newFactory(); if (save) factory.state = save.state;
  screens.show(factory); if (save) wasAway(save.at);
  store();
}
let hiddenAt = 0, saveIn = data.tuning.autosave_seconds;
document.addEventListener('visibilitychange', () => {
  if (manual) return;
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); store(); }
  else if (hiddenAt) { if (screens?.scene === 'play') wasAway(hiddenAt); hiddenAt = 0; lastFrame = clock.now(); }
});

// ---- Input: keys by position (event.code); fingers and mouse from the canvas ---------------
const canvas = document.querySelector<HTMLCanvasElement>('#game')!;
const hit = new Set<string>();
const point = (e: MouseEvent): [number, number] => { const b = canvas.getBoundingClientRect(); return [(e.clientX - b.left) * W / b.width, (e.clientY - b.top) * H / b.height]; };
addEventListener('keydown', e => {
  sound.start(); if (!e.repeat) hit.add(e.code);
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
});
const fingers = new Map<number, { x: number; y: number; last: number; moved: boolean; used: boolean }>();
canvas.addEventListener('pointerdown', e => {
  if (e.button || !screens) return; e.preventDefault(); canvas.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, last: e.clientY, moved: false, used: screens.down(...point(e)) });
});
canvas.addEventListener('pointermove', e => {
  const f = fingers.get(e.pointerId); if (!f) return;
  if (!f.moved && Math.hypot(e.clientX - f.x, e.clientY - f.y) > DRAG) f.moved = true;
  if (f.moved) { screens.drag((e.clientY - f.last) * H / canvas.getBoundingClientRect().height); f.last = e.clientY; }
});
canvas.addEventListener('pointerup', e => {
  sound.start(); // a touch's pointerdown does not count as a gesture
  const f = fingers.get(e.pointerId); fingers.delete(e.pointerId); if (f && !f.moved && !f.used) screens.click(...point(e));
});
canvas.addEventListener('pointercancel', e => fingers.delete(e.pointerId));
canvas.addEventListener('wheel', e => { e.preventDefault(); screens?.drag(-e.deltaY * (e.deltaMode ? 40 : 1) * 1.5); }, { passive: false });

// ---- The loop ---------------------------------------------------------------------------------
function step(): void {
  screens.update(STEP, code => hit.has(code)); hit.clear();
  if ((saveIn -= STEP) <= 0) { saveIn = data.tuning.autosave_seconds; store(); }
}
class Game extends Phaser.Scene {
  private acc = 0;
  constructor() { super('game'); }

  create(): void {
    for (const [key, image] of loaded) this.textures.addImage(key, image);
    screens = new Screens(factory, new Painter(this), sound, { hasSave: () => stored() !== null, start }, calm);
    if (params.get('scene') === 'play') start(true);
    screens.draw(); if (manual) this.game.loop.sleep(); // ?manual=1: only window.game.step() moves the game
    install(hook);
  }
  // Phaser calls this every frame with its own time; delta is in milliseconds.
  update(_time: number, delta: number): void {
    lastFrame = clock.now();
    if (manual) { for (; steps > 0; steps--) step(); }
    else {
      this.acc += Math.min(delta / 1000, 0.25); // a stall never fast-forwards the game
      while (this.acc >= STEP) { step(); this.acc -= STEP; }
    }
    screens.draw();
  }
}

// window.game.step(n): n steps of the game in one of Phaser's frames; with draw false, no frame.
let phaserTime = 0, lastFrame = clock.now(), steps = 0;
const hook = {
  get scene() { return screens.scene; },
  get state() { return factory.state; },
  get events() { return screens.log; },
  press(code: string) { hit.add(code); },
  hold(code: string, on: boolean) { if (on) hit.add(code); }, // no key is held in this game
  step(n = 1, draw = true) { if (!draw) { while (n-- > 0) step(); return; } steps = n; phaserTime += STEP * 1000; game.step(phaserTime, STEP * 1000); },
};

async function load(url: string): Promise<HTMLImageElement> { const im = new Image(); im.src = url; await im.decode(); return im; }
async function font(name: string, url: string): Promise<void> { document.fonts.add(await new FontFace(name, `url(${url})`).load()); }
const [loaded] = await Promise.all([
  Promise.all(art.map(async ([key, url]) => [key.replace(/_ph$/, ''), await load(url)] as const)), font(HEAD, headFont), font(BODY, bodyFont),
]);
const game = new Phaser.Game({
  // Given the page's canvas, Phaser needs its renderer named: WebGL where the browser has it.
  type: document.createElement('canvas').getContext('webgl2') ? Phaser.WEBGL : Phaser.CANVAS,
  canvas, width: W, height: H, backgroundColor: '#030814',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  input: { keyboard: false, mouse: false, touch: false }, audio: { noAudio: true }, banner: false, scene: [Game],
});

// A headless browser on a time budget runs timers but almost no animation frames, so a
// screenshot after its wait would show the first frame. A timer runs one of Phaser's frames
// when none has come for 100 ms on a visible page; a hidden tab stays paused.
if (!manual) setInterval(() => {
  const now = clock.now();
  if (game.isBooted && document.visibilityState === 'visible' && now - lastFrame > 0.1) game.step(now * 1000, (now - lastFrame) * 1000);
}, 50);
