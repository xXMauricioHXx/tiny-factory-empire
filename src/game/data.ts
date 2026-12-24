// The shapes of the files in data/ (data/README.md says what each number means) and the one
// place that loads them. Tests build their own GameData from the same loader and change it.
import config from '../../data/config.json';
import machines from '../../data/chain_machines.json';
import sectors from '../../data/chain_sectors.json';
import workers from '../../data/crew_workers.json';
import managers from '../../data/crew_managers.json';

/** Something to reach: a sector's mission, or how a manager is earned. */
export interface Goal { type: string; goal: number; machine?: string }
/** One machine of the chain, lowest first. */
export interface Machine {
  id: string; name: string; plural: string; art: string;
  rate: number; coins: number; units: number; unlock: number; coin_growth: number; unit_growth: number;
}
/** A sector: two machines, three missions and a bonus for finishing them. */
export interface Sector {
  id: string; name: string; cost: number; machines: string[]; missions: Goal[];
  bonus: { kind: string; value: number; crit?: number; speed?: number };
}
/** A kind of worker; each one posted on a machine adds these. */
export interface Worker {
  id: string; name: string; plural: string; art: string; cost: number; growth: number; slots: number;
  output?: number; speed?: number; crit?: number; discount?: number;
}
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
/** A one-of-a-kind manager, earned once and posted on one machine. */
export interface Manager { id: string; name: string; rarity: Rarity; effect: { kind: string; value: number }; source: Goal }

type Key = Exclude<keyof typeof config, 'seed'>;
/** Every tuning value of data/config.json, as plain numbers. */
export type Tuning = Record<Key, number>;
export interface GameData { tuning: Tuning; machines: Machine[]; sectors: Sector[]; workers: Worker[]; managers: Manager[] }

export const DEFAULT_SEED = config.seed;

/** A fresh copy of the game's data. */
export function loadData(): GameData {
  const tuning = Object.fromEntries(Object.entries(config).filter(([k]) => k !== 'seed')
    .map(([k, v]) => [k, (v as { value: number }).value])) as Tuning;
  return structuredClone({ tuning, machines, sectors, workers, managers }) as GameData;
}
