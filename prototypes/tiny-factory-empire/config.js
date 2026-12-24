// PROTOTYPE - NOT FOR PRODUCTION
// Question: gastar máquinas de baixo para comprar a de cima é uma escolha interessante por 10 minutos?
// Date: 2026-12-24
// Every tuning value lives here, each with value, min, max and step. The game reads them live
// through tune.<name> (index.html); the tweak panel, an add-on, writes them back here.
window.CONFIG = {
  seed: 1,
  volume: { value: 0.4, min: 0, max: 1, step: 0.05 },

  // The chain: units each machine makes per second (m0 makes screws, m1 makes m0, and so on)
  m0_rate: { value: 1, min: 0.1, max: 5, step: 0.1 },
  m1_rate: { value: 0.2, min: 0.02, max: 2, step: 0.02 },
  m2_rate: { value: 0.1, min: 0.01, max: 1, step: 0.01 },
  m3_rate: { value: 0.05, min: 0.01, max: 1, step: 0.01 },

  // Price of the first one, in coins and in units of the machine below; growth is per unit BOUGHT
  m0_coins: { value: 10, min: 1, max: 100, step: 1 },
  m1_coins: { value: 150, min: 10, max: 2000, step: 10 },
  m2_coins: { value: 2000, min: 100, max: 20000, step: 100 },
  m3_coins: { value: 40000, min: 1000, max: 400000, step: 1000 },
  m1_units: { value: 10, min: 1, max: 100, step: 1 },
  m2_units: { value: 8, min: 1, max: 100, step: 1 },
  m3_units: { value: 8, min: 1, max: 100, step: 1 },
  m0_growth: { value: 1.09, min: 1.01, max: 1.3, step: 0.01 },
  coin_growth: { value: 1.15, min: 1.01, max: 1.3, step: 0.01 }, // machines 1 to 3
  unit_growth: { value: 1.07, min: 1, max: 1.3, step: 0.01 },

  // Unlocks: how many of the machine below must have been obtained in all (the first one is free)
  m1_unlock: { value: 12, min: 1, max: 100, step: 1 },
  m2_unlock: { value: 15, min: 1, max: 100, step: 1 },
  m3_unlock: { value: 10, min: 1, max: 100, step: 1 },
  sector2_cost: { value: 5000, min: 0, max: 100000, step: 500 }, // coins

  // Selling and tapping
  screw_price: { value: 1, min: 0.1, max: 10, step: 0.1 }, // coins a screw
  tap_screws: { value: 1, min: 0, max: 20, step: 1 },
  tap_share: { value: 0.03, min: 0, max: 0.5, step: 0.01 }, // of one second's sales, added to a tap

  // Milestones: total ever obtained of a machine; each one multiplies its output
  milestone_mult: { value: 2, min: 1, max: 5, step: 0.25 },
  milestone_1: { value: 25, min: 5, max: 100, step: 5 },
  milestone_2: { value: 100, min: 20, max: 1000, step: 10 },
  milestone_3: { value: 500, min: 100, max: 5000, step: 50 },
  milestone_4: { value: 2000, min: 500, max: 20000, step: 100 },
  milestone_5: { value: 10000, min: 2000, max: 100000, step: 1000 },
  milestone_6: { value: 50000, min: 10000, max: 1000000, step: 10000 },

  // Missions and sector bonuses
  s1_screws: { value: 3000, min: 100, max: 100000, step: 100 },
  s1_cutters: { value: 10, min: 1, max: 100, step: 1 },
  s1_workers: { value: 2, min: 1, max: 10, step: 1 },
  s2_screws: { value: 2000000, min: 10000, max: 100000000, step: 10000 },
  s2_engines: { value: 40, min: 1, max: 500, step: 1 },
  s2_conveyors: { value: 4, min: 1, max: 100, step: 1 },
  s1_bonus: { value: 0.1, min: 0, max: 1, step: 0.05 }, // presses and cutters
  s2_bonus: { value: 0.15, min: 0, max: 1, step: 0.05 }, // engines and conveyors

  // Workers
  op_cost: { value: 300, min: 10, max: 10000, step: 10 }, // coins
  tec_cost: { value: 150, min: 10, max: 10000, step: 10 },
  worker_growth: { value: 1.5, min: 1, max: 3, step: 0.05 },
  op_bonus: { value: 0.1, min: 0, max: 1, step: 0.01 },
  tec_bonus: { value: 0.04, min: 0, max: 1, step: 0.01 },
  op_slots: { value: 5, min: 1, max: 10, step: 1 }, // a machine
  tec_slots: { value: 3, min: 1, max: 10, step: 1 },

  // While the game is closed or hidden
  away_share: { value: 0.5, min: 0, max: 1, step: 0.05 }, // of normal output
  away_hours: { value: 8, min: 0, max: 48, step: 1 }, // the most that counts
};
