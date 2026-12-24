// Vitest: the factory's rules (design/game-brief.md), run in Node with no browser.
import { describe, expect, it } from 'vitest';
import { loadData } from '../../src/game/data';
import { Factory, newState } from '../../src/game/factory';
import { makeRng } from '../../src/game/rng';
import { decode, encode } from '../../src/game/save';
import { fmt, span } from '../../src/game/format';

const STEP = 1 / 60;
const make = (seed = 7): Factory => new Factory(loadData(), makeRng(seed));
const run = (f: Factory, seconds: number): void => { for (let i = 0; i < Math.round(seconds / STEP); i++) f.update(STEP); };
/** A factory with every sector open, every machine running and plenty of coins. */
function rich(): Factory {
  const f = make(), s = f.state;
  s.open = f.data.sectors.length; s.unlocked = s.unlocked.map(() => true);
  s.own = s.own.map(() => 1000); s.coins = 1e30;
  return f;
}

describe('data', () => {
  it('sectors_cover_every_machine_once_in_chain_order', () => {
    const d = loadData();
    expect(d.sectors.flatMap(s => s.machines)).toEqual(d.machines.map(m => m.id));
  });
  it('goals_name_machines_that_exist', () => {
    const d = loadData(), f = make();
    for (const g of [...d.sectors.flatMap(s => s.missions), ...d.managers.map(m => m.source)]) {
      expect(() => f.progress(g)).not.toThrow();
      if (g.type === 'total') expect(f.machine(g.machine!)).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('chain', () => {
  it('press_sells_screws_for_coins', () => {
    const f = make(); run(f, 10);
    expect(f.state.coins).toBeCloseTo(10, 4);
  });
  it('a_machine_makes_the_machine_below_it', () => {
    const f = make(); f.state.unlocked[1] = true; f.state.own[1] = 5;
    const before = f.state.own[0]; run(f, 1);
    expect(f.state.own[0] - before).toBeCloseTo(5 * f.data.machines[1].rate, 4);
  });
  it('unlocking_a_machine_gives_the_first_one_free', () => {
    const f = make(); f.state.total[0] = f.data.machines[1].unlock; f.update(STEP);
    expect(f.state.unlocked[1]).toBe(true);
    expect(f.state.own[1]).toBe(1);
    expect(f.state.unlocked[2]).toBe(false);
  });
});

describe('buy', () => {
  it('buying_spends_coins_and_the_machines_below', () => {
    const f = rich(), p = f.price(1, 3), coins = f.state.coins = p.coins + 5;
    expect(f.buy(1, 3)).toBe(true);
    expect(f.state.coins).toBe(coins - p.coins);
    expect(f.state.own[0]).toBe(1000 - p.units);
    expect(f.state.own[1]).toBe(1003);
  });
  it('buying_without_enough_machines_below_changes_nothing', () => {
    const f = rich(); f.state.own[0] = 1; const before = structuredClone(f.state);
    expect(f.buy(1, 1)).toBe(false);
    expect(f.state).toEqual(before);
  });
  it('affordable_is_the_most_that_can_be_paid', () => {
    const f = rich(), n = f.affordable(2);
    expect(n).toBeGreaterThan(0);
    expect(f.canPay(2, f.price(2, n))).toBe(true);
    expect(f.canPay(2, f.price(2, n + 1))).toBe(false);
  });
  it('milestones_count_every_unit_obtained_not_the_ones_left', () => {
    const f = rich(); f.state.total[1] = 100; const a = f.output(1);
    f.state.total[1] = 99; expect(a / f.output(1)).toBeCloseTo(f.data.tuning.milestone_mult, 9);
    f.state.total[1] = 100; f.state.own[1] = 500; expect(f.output(1)).toBeCloseTo(a / 2, 9);
  });
});

describe('workers', () => {
  it('each_kind_changes_its_own_number', () => {
    const f = rich(), base = f.output(0), cost = f.price(0, 1000).coins;
    const kind = (id: string): number[] => f.data.workers.map(w => (w.id === id ? 1 : 0));
    expect(f.output(0, { crew: kind('operator') }) / base).toBeCloseTo(1.1, 9);
    expect(f.output(0, { crew: kind('technician') }) / base).toBeCloseTo(1.04, 9);
    expect(f.critChance(0, { crew: kind('engineer') })).toBeCloseTo(0.02, 9);
    f.state.crew[0] = kind('supervisor');
    expect(f.price(0, 1000).coins / cost).toBeCloseTo(0.97, 3);
    expect(f.output(0) / base).toBeCloseTo(1.05, 9);
  });
  it('assigning_more_workers_than_are_free_is_refused', () => {
    const f = rich(); f.hire(0);
    expect(f.assign(0, [1, 0, 0, 0], null)).toBe(true);
    expect(f.assign(1, [1, 0, 0, 0], null)).toBe(false);
    expect(f.free(0)).toBe(0);
  });
});

describe('managers', () => {
  const post = (f: Factory, id: string, i: number): void => { f.state.managers.push(id); expect(f.assign(i, f.state.crew[i], id)).toBe(true); };
  it('a_manager_works_on_one_machine_at_a_time', () => {
    const f = rich(); post(f, 'dora', 0); f.assign(3, f.state.crew[3], 'dora');
    expect(f.state.posted[0]).toBe(null);
    expect(f.state.posted[3]).toBe('dora');
  });
  it('a_manager_not_earned_yet_cannot_be_posted', () => {
    expect(rich().assign(0, [0, 0, 0, 0], 'dora')).toBe(false);
  });
  it('common_helps_its_machine_and_rare_the_whole_sector', () => {
    const f = rich(), a = [0, 1, 2].map(i => f.output(i));
    post(f, 'dora', 0); expect(f.output(0) / a[0]).toBeCloseTo(1.25, 9); expect(f.output(1)).toBe(a[1]);
    post(f, 'nina', 0); expect(f.output(1) / a[1]).toBeCloseTo(1.5, 9); expect(f.output(2)).toBe(a[2]);
  });
  it('epic_discount_uses_fewer_machines_below', () => {
    const f = rich(), units = f.price(2, 20).units; post(f, 'vera', 3);
    expect(f.price(2, 20).units / units).toBeCloseTo(0.85, 2);
  });
  it('legendary_cascade_also_makes_the_machine_two_below', () => {
    const f = rich(), g = rich(); post(f, 'alma', 2); f.update(STEP); g.update(STEP);
    expect(f.state.own[0]).toBeGreaterThan(g.state.own[0]);
  });
  it('legendary_auto_buy_buys_alone_within_its_share', () => {
    const f = rich(); post(f, 'zeca', 1); run(f, 2.1);
    expect(f.state.bought[1]).toBe(2);
  });
  it('managers_are_earned_by_goals_and_only_once', () => {
    const f = make(); f.state.taps = 150; f.update(STEP); f.update(STEP);
    expect(f.state.managers).toEqual(['tito']);
  });
});

describe('sectors', () => {
  it('finishing_the_missions_allows_opening_the_next_sector', () => {
    const f = make(), s = f.state; s.coins = 1e9;
    expect(f.openSector()).toBe(false);
    s.sold = 3000; s.total[1] = 10; s.hired[0] = 2; f.update(STEP);
    expect(s.done[0]).toBe(true);
    expect(s.managers).toContain('dora');
    expect(f.openSector()).toBe(true);
    expect(s.open).toBe(2);
  });
  it('sector_bonus_applies_only_to_its_machines', () => {
    const f = rich(), a = f.output(0), b = f.output(2); f.state.done[0] = true;
    expect(f.output(0) / a).toBeCloseTo(1.1, 9);
    expect(f.output(2)).toBe(b);
  });
});

describe('criticals and replay', () => {
  it('a_critical_multiplies_output_for_a_while', () => {
    const f = rich(); f.state.own = f.state.own.map((n, i) => (i ? 0 : n)); f.data.workers[2].crit = 1; f.state.crew[0] = [0, 0, 1, 0]; run(f, 1.1);
    expect(f.critLeft[0]).toBeGreaterThan(0);
    const sold = f.state.sold, normal = f.output(0) * STEP; f.update(STEP);
    expect((f.state.sold - sold) / normal).toBeCloseTo(f.data.tuning.crit_mult, 2);
  });
  it('the_same_seed_repeats_the_same_run', () => {
    const play = () => { const f = make(3); f.state.unlocked[1] = true; f.state.crew[0] = [0, 0, 3, 0]; run(f, 120); return f.state; };
    expect(play()).toEqual(play());
    expect(play().crits).toBeGreaterThan(0);
  });
});

describe('away and save', () => {
  it('away_time_earns_half_and_stops_at_the_cap', () => {
    const f = make(); expect(f.away(1000)).toBeCloseTo(500, 3);
    const g = make(), h = make();
    expect(g.away(1e9)).toBeCloseTo(h.away(8 * 3600), 3);
  });
  it('a_save_comes_back_equal', () => {
    const f = rich(); run(f, 1); const d = loadData();
    expect(decode(encode(f.state, 5), d)).toEqual({ at: 5, state: f.state });
  });
  it('a_broken_save_is_refused', () => {
    const d = loadData(), bad = newState(d); bad.own = [1];
    for (const t of [null, '', '{', '{"at":1}', encode(bad, 1), encode({ ...newState(d), coins: -1 }, 1)]) expect(decode(t, d)).toBe(null);
  });
});

describe('format', () => {
  it('numbers_read_short', () => {
    expect([999, 1234, 3000, 52700, 2.5e18].map(v => fmt(v))).toEqual(['999', '1,23K', '3K', '52,7K', '2,50Qi']);
    expect(fmt(1.25, true)).toBe('1,3');
    expect(span(3725)).toBe('1h 2min');
  });
});
