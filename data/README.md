# Game data

Every number of the game, read by `src/game/data.ts`. The design is in `design/game-brief.md`.

- **`config.json`**: general tuning, each with value, min, max and step. `crit_mult` and `crit_seconds`: how strong and how long a critical is. `away_share` and `away_hours`: output kept while the game is closed, and for how long.
- **`chain_machines.json`**: the machines, lowest first; each makes the one before it (the first makes screws).
  - `rate`: units one machine makes a second. `coins`, `units`: price of the first one, in coins and in machines below.
  - `coin_growth`, `unit_growth`: how much each purchase raises that price. `unlock`: machines below, ever obtained, that unlock it.
- **`chain_sectors.json`**: `cost` to open, its two `machines`, three `missions` and the `bonus` for finishing them.
  - Bonus kinds: `sector_output`, `global_output`, `away` (earnings while closed); `crit` and `speed` may be added to any.
  - Goal types: `sold`, `total` (of a `machine`), `hired`, `taps`, `crits`, `sector` (its number, once complete).
- **`crew_workers.json`**: `cost` and its `growth`, `slots` on each machine, and what each one adds: `output`, `speed`, `crit`, `discount` (shares: 0.1 is 10%).
- **`crew_managers.json`**: `rarity`, `effect` and `source`, the goal that earns the manager.
  - Effect kinds: `machine_output`, `sector_output`, `sector_discount` (fewer machines below), `sector_crit`, `cascade` (also makes the machine two below), `auto_buy` (buys alone when the price is at most this share of what the player has).

A machine, worker or sector added or removed makes older saves unreadable: the game starts anew.
