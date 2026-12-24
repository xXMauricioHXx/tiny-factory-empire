// Playwright: the single-file build opened from disk, driven through the
// game-state hook (src/hook.ts). npm run smoke runs only the @boot test.
import { expect, test, type Page } from '@playwright/test';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

type S = { coins: number; sold: number; taps: number; own: number[]; bought: number[]; total: number[]; hired: number[]; crew: number[][]; open: number; done: boolean[]; unlocked: boolean[]; managers: string[]; posted: (string | null)[] };
const build = (query: string): string => `${pathToFileURL(resolve('dist-single/index.html')).href}?${query}`;
const EVIDENCE = 'production/qa/evidence';

/** Opens the build and collects every page error and console error. */
async function open(page: Page, query: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(build(query));
  // Until the game installs its hook, window.game is the canvas (an element's id is a window
  // property), so wait for the hook itself: a library may start after the page has loaded.
  await expect.poll(() => page.evaluate(() => typeof window.game?.step)).toBe('function');
  return errors;
}
const step = (page: Page, n = 1): Promise<void> => page.evaluate(k => window.game!.step(k), n);
const state = (page: Page): Promise<S> => page.evaluate(() => structuredClone(window.game!.state) as S);
/** Clicks a point given in the game's own 1080 x 1920 pixels, then runs one step. */
async function click(page: Page, x: number, y: number): Promise<void> {
  const b = (await page.locator('#game').boundingBox())!;
  await page.mouse.click(b.x + x * b.width / 1080, b.y + y * b.height / 1920); await step(page, 2);
}
/** Puts the factory in the late game: every sector open, coins, crew and managers. */
async function late(page: Page): Promise<void> {
  await page.evaluate(() => {
    const s = window.game!.state as S; s.taps = 9; s.open = 4; s.done = [true, true, true, false, false, false];
    s.unlocked = s.unlocked.map((_, i) => i < 7); s.own = [4e9, 2e7, 3e5, 8000, 700, 60, 12, 0, 0, 0, 0, 0]; s.total = [9e9, 5e7, 6e5, 9000, 900, 80, 14, 0, 0, 0, 0, 0];
    s.coins = 7.3e9; s.sold = 8e10; s.hired = [22, 12, 5, 3]; s.crew[0] = [5, 3, 3, 2]; s.crew[6] = [4, 2, 0, 1];
    s.managers = ['dora', 'nina', 'vera', 'tito']; s.posted[6] = 'nina'; s.posted[0] = 'dora';
  });
  await step(page, 2);
}

test.use({ viewport: { width: 540, height: 960 } });

test('boots to the title screen with no errors @boot', async ({ page }) => {
  const errors = await open(page, 'manual=1');
  expect(await page.evaluate(() => window.game!.scene)).toBe('title');
  const size = await page.locator('#game').boundingBox();
  expect(size && size.width > 0 && size.height > 0).toBe(true);
  await page.screenshot({ path: `${EVIDENCE}/game_title.png` });
  expect(errors).toEqual([]);
});

test('a scripted run plays the opening, and the same seed repeats it exactly', async ({ page }) => {
  async function run(): Promise<S> {
    await open(page, 'manual=1&seed=7&scene=play');
    await page.evaluate(() => {
      const g = window.game!;
      for (let i = 0; i < 400; i++) { g.press('Space'); if (i % 20 === 0) { g.press('Digit2'); g.press('Digit1'); } g.step(6, false); }
      g.step();
    });
    return state(page);
  }
  const first = await run();
  expect(first.taps).toBe(400);
  expect(first.unlocked[1]).toBe(true);
  expect(first.bought[0]).toBeGreaterThan(5);
  await page.screenshot({ path: `${EVIDENCE}/game_opening.png` });
  expect(await run()).toEqual(first);
});

test('clicks press, buy, hire and post workers', async ({ page }) => {
  const errors = await open(page, 'manual=1&scene=play');
  await click(page, 160, 1290); // the press, the lower card of sector 1
  expect((await state(page)).taps).toBe(1);
  await late(page);
  await click(page, 24 + 4 * 173 + 80, 611); // the tab of sector 5, still closed
  await page.screenshot({ path: `${EVIDENCE}/game_sector_locked.png` });
  await click(page, 24 + 3 * 173 + 80, 611); // the tab of sector 4: machines 7 and 8
  await step(page, 240);
  await page.screenshot({ path: `${EVIDENCE}/game_chain_late.png` });
  const before = await state(page);
  await click(page, 660, 1153 + 224); // the lower card: machine 7
  expect((await state(page)).bought[6]).toBe(before.bought[6] + 1);

  await click(page, 410, 1828); // the crew
  await click(page, 250, 291); // hire an operator
  expect((await state(page)).hired[0]).toBe(23);
  await click(page, 160, 1153 + 316); // one more operator on machine 7
  expect((await state(page)).crew[6][0]).toBe(5);
  await click(page, 160, 1153 + 420); // and one less
  expect((await state(page)).crew[6][0]).toBe(4);
  await page.screenshot({ path: `${EVIDENCE}/game_crew.png` });
  await page.evaluate(() => { window.game!.press('ArrowLeft'); window.game!.step(); window.game!.press('KeyQ'); window.game!.step(); window.game!.press('Digit1'); window.game!.step(); });
  expect((await state(page)).bought[4]).toBe(before.bought[4] + 1); // sector 3's lower machine, by keys
  expect(errors).toEqual([]);
});

test('clicks post managers and show the sectors', async ({ page }) => {
  const errors = await open(page, 'manual=1&scene=play'); await late(page);
  await click(page, 670, 1828); // the managers
  await page.screenshot({ path: `${EVIDENCE}/game_managers.png` });
  await click(page, 280, 400); // Dora
  await page.screenshot({ path: `${EVIDENCE}/game_manager_choice.png` });
  await click(page, 180 + 238, 650); // moves to machine 2
  expect((await state(page)).posted.slice(0, 2)).toEqual([null, 'dora']);

  await click(page, 930, 1828); // the sectors
  await page.screenshot({ path: `${EVIDENCE}/game_sectors.png` });
  expect(errors).toEqual([]);
});

test('finishing the last sector shows the results, and play goes on', async ({ page }) => {
  await open(page, 'manual=1&scene=play'); await late(page);
  await page.evaluate(() => {
    const s = window.game!.state as S; s.open = 6; s.done = [true, true, true, true, true, false]; s.unlocked = s.unlocked.map(() => true); s.sold = 2e18; s.total[10] = 30; s.total[11] = 6; s.own[10] = 30; s.own[11] = 6;
  });
  await step(page, 2);
  expect(await page.evaluate(() => window.game!.scene)).toBe('results');
  await page.screenshot({ path: `${EVIDENCE}/game_results.png` });
  await page.evaluate(() => { window.game!.press('Enter'); window.game!.step(); });
  expect(await page.evaluate(() => window.game!.scene)).toBe('play');
});

test('the factory is saved, comes back, and earns while closed', async ({ page }) => {
  await open(page, 'manual=1&save=1&scene=play');
  await step(page, 660); // past the first autosave
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tiny-factory-empire')!));
  expect(saved.state.sold).toBeGreaterThan(9);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('tiny-factory-empire')!); s.at -= 3600e3; localStorage.setItem('tiny-factory-empire', JSON.stringify(s)); });
  await open(page, 'manual=1&save=1');
  await page.evaluate(() => { window.game!.press('Enter'); window.game!.step(); });
  expect((await state(page)).sold - saved.state.sold).toBeGreaterThan(1790); // an hour at 1 a second, at half
  await step(page); await page.screenshot({ path: `${EVIDENCE}/game_away.png` });
  await page.evaluate(() => { window.game!.press('Enter'); window.game!.step(60); });
  expect((await state(page)).coins).toBeGreaterThan(1790);
});
