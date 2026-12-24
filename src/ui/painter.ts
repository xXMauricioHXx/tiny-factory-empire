// Draws a screen from plain calls, in order, every frame: image(), text(), plate()... Behind the
// calls it keeps Phaser objects and reuses them, so an unchanged screen makes nothing new.
// Plates, frames and icons are drawn once into textures.
import * as Phaser from 'phaser';

export const HEAD = 'Archivo Black', BODY = 'Barlow Condensed';
export const C = { white: '#ffffff', soft: '#a9c6f2', gold: '#ffc83a', green: '#7be84a', red: '#ff7a6b', grey: '#b4bfd0', ink: '#3a1d00', pale: '#ffb3a8' } as const;
/** Each skin: top, bottom, rim, edge. */
const SKIN = {
  navy: ['#16407f', '#0b2350', '#3f86dd', '#081835'], inset: ['#071632', '#0b2048', '#1d4a8c', '#050f24'],
  grey: ['#3a4557', '#242d3c', '#66748a', '#141a25'], green: ['#4fae1c', '#2f7d12', '#a8f06c', '#1c5a08'],
  blue: ['#2f86ee', '#1656b8', '#7cc0ff', '#0a2c66'], red: ['#ee5a4a', '#b22a20', '#ff9c8f', '#5e100a'],
  gold: ['#ffcf4a', '#e08a10', '#ffeaa0', '#6e3c02'], off: ['#4a5568', '#343d4d', '#6b788c', '#1b222e'],
} as const;
export type Skin = keyof typeof SKIN;
/** Ring colours: a working machine, a locked one and the manager rarities. */
const RING = { live: '#4d9bf0', off: '#66748a', common: '#b4bfd0', rare: '#4d9bf0', epic: '#c06bff', legendary: '#ffc83a', critical: '#ff7a3a' } as const;
export type Ring = keyof typeof RING;
export type Icon = 'speaker' | 'muted' | 'pause' | 'plus' | 'minus' | 'down';
type Ctx = CanvasRenderingContext2D;
interface TextOptions { align?: 'left' | 'center' | 'right'; font?: string; max?: number; wrap?: number; alpha?: number }

export class Painter {
  private depth = 0;
  private readonly images: Phaser.GameObjects.Image[] = [];
  private used = 0;
  private readonly texts = new Map<string, { list: Phaser.GameObjects.Text[]; used: number }>();
  /** Everything drawn is shown at this opacity. */
  alpha = 1;

  constructor(private readonly scene: Phaser.Scene) {}

  /** Starts a frame. */
  begin(): void { this.depth = 0; this.used = 0; this.alpha = 1; for (const p of this.texts.values()) p.used = 0; }
  /** Ends it: whatever was not drawn this time is hidden. */
  end(): void {
    for (let i = this.used; i < this.images.length; i++) this.images[i].setVisible(false);
    for (const p of this.texts.values()) for (let i = p.used; i < p.list.length; i++) p.list[i].setVisible(false);
  }

  /** A texture at a centre, at an exact size. */
  image(key: string, cx: number, cy: number, w: number, h: number, rot = 0, alpha = 1, tint = 0xffffff): void {
    const im = this.images[this.used] ?? (this.images[this.used] = this.scene.add.image(0, 0, key));
    this.used++;
    if (im.texture.key !== key) im.setTexture(key);
    im.setPosition(cx, cy).setDisplaySize(w, h).setRotation(rot).setAlpha(alpha * this.alpha).setTint(tint).setVisible(true);
    this.order(im);
  }
  /** A texture that fits a square, keeping its shape. */
  sprite(key: string, cx: number, cy: number, size: number, rot = 0, alpha = 1): void {
    const s = this.scene.textures.get(key).getSourceImage(), k = size / Math.max(s.width, s.height);
    this.image(key, cx, cy, s.width * k, s.height * k, rot, alpha);
  }
  /** A flat rectangle. */
  fill(x: number, y: number, w: number, h: number, colour: number, alpha = 1): void {
    if (w > 0 && h > 0) this.image(this.bake('white', 8, 8, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 8, 8); }), x + w / 2, y + h / 2, w, h, 0, alpha, colour);
  }
  /** One line (or wrapped lines) of text, centred on y; returns its width. */
  text(s: string, x: number, y: number, size: number, colour: string, { align = 'left', font = BODY, max = 0, wrap = 0, alpha = 1 }: TextOptions = {}): number {
    const key = `${font}|${size}|${colour}|${wrap}|${align}`;
    let pool = this.texts.get(key); if (!pool) this.texts.set(key, pool = { list: [], used: 0 });
    let t = pool.list[pool.used];
    if (!t) {
      t = this.scene.add.text(0, 0, s, { fontFamily: `"${font}", sans-serif`, fontSize: `${size}px`, color: colour, align, padding: { x: 4, y: 4 } });
      if (font === HEAD && colour !== C.ink) t.setStroke('#061126', size / 6);
      if (wrap) t.setWordWrapWidth(wrap).setLineSpacing(-4);
      pool.list.push(t);
    }
    pool.used++;
    if (t.text !== s) t.setText(s);
    const k = max && t.width > max ? max / t.width : 1;
    t.setOrigin(align === 'left' ? 0 : align === 'right' ? 1 : 0.5, 0.5).setScale(k).setPosition(x, y).setAlpha(alpha * this.alpha).setVisible(true);
    this.order(t);
    return t.width * k;
  }
  /** A chamfered metal plate. */
  plate(x: number, y: number, w: number, h: number, skin: Skin, rivets = false): void {
    const key = this.bake(`plate|${w}|${h}|${skin}|${rivets}`, w, h, g => drawPlate(g, w, h, skin, rivets));
    this.image(key, x + w / 2, y + h / 2, w, h);
  }
  /** A progress bar, f from 0 to 1. */
  bar(x: number, y: number, w: number, h: number, f: number, skin: 'green' | 'gold'): void {
    this.plate(x, y, w, h, 'inset');
    const iw = (w - 16) * Math.max(0, Math.min(1, f)); if (iw < 2) return;
    const key = this.bake(`fill|${h}|${skin}`, 8, h - 16, g => { g.fillStyle = grad(g, h - 16, SKIN[skin][2], SKIN[skin][1]); g.fillRect(0, 0, 8, h - 16); });
    this.image(key, x + 8 + iw / 2, y + h / 2, iw, h - 16);
  }
  /** A round metal frame, with a portrait cut to fit it when one is given. */
  frame(cx: number, cy: number, r: number, ring: Ring, portrait?: string, alpha = 1): void {
    const key = this.bake(`frame|${r}|${ring}|${portrait ?? ''}`, r * 2, r * 2, g => {
      const disc = (rr: number, c: string): void => { g.beginPath(); g.arc(r, r, rr, 0, 7); g.fillStyle = c; g.fill(); }, e = r / 104;
      disc(r, '#061126'); disc(r - 4 * e, RING[ring]); disc(r - 13 * e, '#061126'); disc(r - 16 * e, ring === 'off' ? '#252e3d' : '#0f3269');
      if (portrait) { g.clip(); const d = r * 2 - 20 * e; g.drawImage(this.scene.textures.get(portrait).getSourceImage() as HTMLImageElement, r - d / 2, r - d / 2, d, d); }
    });
    this.image(key, cx, cy, r * 2, r * 2, 0, alpha);
  }
  icon(name: Icon, cx: number, cy: number, size = 72): void { this.image(this.bake(`icon|${name}`, 72, 72, g => drawIcon(g, name)), cx, cy, size, size); }
  /** The factory floor behind everything; a band of it hides what scrolls under the panels. */
  floor(top = 0, bottom = 1920): void {
    const key = this.bake(`floor|${top}|${bottom}`, 1080, bottom - top, g => {
      g.translate(0, -top); g.fillStyle = grad(g, 1920, '#0b1d40', '#050d1f'); g.fillRect(0, 0, 1080, 1920);
      g.strokeStyle = 'rgba(80,140,220,.07)'; g.lineWidth = 3;
      for (let i = -22; i < 13; i++) { g.beginPath(); g.moveTo(i * 90, 0); g.lineTo(i * 90 + 1920, 1920); g.stroke(); }
    });
    this.image(key, 540, (top + bottom) / 2, 1080, bottom - top);
  }

  private order(o: Phaser.GameObjects.Image | Phaser.GameObjects.Text): void { this.depth++; if (o.depth !== this.depth) o.setDepth(this.depth); }
  private bake(key: string, w: number, h: number, draw: (g: Ctx) => void): string {
    if (!this.scene.textures.exists(key)) { const t = this.scene.textures.createCanvas(key, w, h)!; draw(t.context); t.refresh(); }
    return key;
  }
}

function grad(g: Ctx, h: number, a: string, b: string): CanvasGradient { const v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, a); v.addColorStop(1, b); return v; }
function chamfer(g: Ctx, o: number, w: number, h: number, c: number): void {
  const r = w - o, b = h - o;
  g.beginPath(); g.moveTo(o + c, o); g.lineTo(r - c, o); g.lineTo(r, o + c); g.lineTo(r, b - c); g.lineTo(r - c, b); g.lineTo(o + c, b); g.lineTo(o, b - c); g.lineTo(o, o + c); g.closePath();
}
function drawPlate(g: Ctx, w: number, h: number, skin: Skin, rivets: boolean): void {
  const [a, b, rim, edge] = SKIN[skin], c = Math.min(18, h / 4);
  chamfer(g, 0, w, h, c); g.fillStyle = edge; g.fill();
  chamfer(g, 4, w, h, c - 2); g.fillStyle = grad(g, h, rim, b); g.fill();
  chamfer(g, h < 60 ? 7 : 10, w, h, c - 4); g.fillStyle = grad(g, h, a, b); g.fill();
  g.save(); g.clip(); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, 0, w, Math.min(h * 0.4, 46)); g.restore();
  if (rivets) for (const [x, y] of [[27, 27], [w - 27, 27], [27, h - 27], [w - 27, h - 27]]) {
    g.beginPath(); g.arc(x, y, 8, 0, 7); g.fillStyle = edge; g.fill();
    g.beginPath(); g.arc(x - 1, y - 1, 5, 0, 7); g.fillStyle = rim; g.fill();
    g.fillStyle = edge; g.fillRect(x - 4, y - 1.5, 7, 2);
  }
}
function drawIcon(g: Ctx, name: Icon): void {
  g.translate(36, 36); g.fillStyle = g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath();
  if (name === 'pause') { g.fillRect(-17, -20, 12, 40); g.fillRect(5, -20, 12, 40); }
  else if (name === 'plus' || name === 'minus') { g.fillRect(-18, -5, 36, 10); if (name === 'plus') g.fillRect(-5, -18, 10, 36); }
  else if (name === 'down') { g.moveTo(-22, -11); g.lineTo(22, -11); g.lineTo(0, 15); g.fill(); }
  else {
    g.moveTo(-26, -8); g.lineTo(-14, -8); g.lineTo(0, -21); g.lineTo(0, 21); g.lineTo(-14, 8); g.lineTo(-26, 8); g.fill(); g.beginPath();
    if (name === 'muted') { g.strokeStyle = C.red; g.moveTo(8, -10); g.lineTo(24, 10); g.moveTo(24, -10); g.lineTo(8, 10); }
    else { g.arc(2, 0, 10, -1, 1); g.moveTo(12, -16); g.arc(2, 0, 19, -1, 1); }
    g.stroke();
  }
}
