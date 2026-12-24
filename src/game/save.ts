// Turns a factory into text and back. A save that does not fit the data is refused, never patched.
import type { GameData } from './data';
import { newState, type State } from './factory';

export interface Save { at: number; state: State }

/** The save as text; at is the wall clock in milliseconds. */
export function encode(state: State, at: number): string { return JSON.stringify({ at, state }); }

/** The save in this text, or null when there is none or it does not fit this version's data. */
export function decode(text: string | null, d: GameData): Save | null {
  if (!text) return null;
  try {
    const s = JSON.parse(text) as Save;
    return Number.isFinite(s.at) && fits(s.state, newState(d)) ? s : null;
  } catch { return null; }
}

function fits(a: unknown, like: unknown, key = ''): boolean { // the same shape as a new state, with sound numbers
  if (key === 'managers') return Array.isArray(a) && a.every(x => typeof x === 'string');
  if (key === 'posted') return Array.isArray(a) && a.length === (like as unknown[]).length && a.every(x => x === null || typeof x === 'string');
  if (key === 'v') return a === like;
  if (Array.isArray(like)) return Array.isArray(a) && a.length === like.length && like.every((l, i) => fits(a[i], l));
  if (typeof like === 'object' && like) return typeof a === 'object' && a !== null && Object.entries(like).every(([k, l]) => fits((a as Record<string, unknown>)[k], l, k));
  return typeof a === typeof like && (typeof a !== 'number' || (Number.isFinite(a) && a >= 0));
}
