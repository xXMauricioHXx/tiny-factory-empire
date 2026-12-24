# Technical Preferences

<!-- project.yaml at the repo root is the machine-readable source of truth for
     engine, specialists, naming, performance, platform, and testing.framework.
     This file is the human-readable LEGACY FALLBACK: agents and skills resolve
     each key from project.yaml first and fall back here only when the
     project.yaml key is absent. /setup-engine dual-writes both.
     Forbidden patterns and allowed libraries are NOT migrated — they live only
     in this file. Populated by /setup-engine; updated as decisions are made. -->

## Engine & Language

- **Engine**: Web (Vite 8.3.8, TypeScript 7.0.2, Phaser 4.2.1)
- **Language**: TypeScript
- **Rendering**: Phaser 4 (WebGL; Canvas fallback is deprecated)
- **Physics**: none

## Input & Platform

<!-- Written by /setup-engine. Read by /ux-design, /ux-review, /test-setup, /team-ui, and /dev-story -->
<!-- to scope interaction specs, test helpers, and implementation to the correct input methods. -->

- **Target Platforms**: Web (mobile and desktop browsers)
- **Input Methods**: Touch, Mouse
- **Primary Input**: Touch
- **Gamepad Support**: None
- **Touch Support**: Full
- **Platform Notes**: Portrait 9:16 layout, 1080 x 1920 reference, scaled to fit and centred on desktop. Every action must work with a single tap or click; no hover-only interactions.

## Naming Conventions

- **Classes**: PascalCase, also types and interfaces (`GameHook`)
- **Variables**: camelCase, also functions (`newState()`)
- **Signals/Events**: handlers `on<Event>`
- **Files**: kebab-case (`machine-card.ts`)
- **Scenes/Prefabs**: snake_case scene keys
- **Constants**: SCREAMING_SNAKE for module-level constants (`STEP`)

## Performance Budgets

- **Target Framerate**: 60 fps
- **Frame Budget**: 16.6 ms
- **Draw Calls**: [TO BE CONFIGURED]
- **Memory Ceiling**: [TO BE CONFIGURED]

## Testing

- **Framework**: Vitest (unit), Playwright (integration)
- **Minimum Coverage**: [TO BE CONFIGURED]
- **Required Tests**: Balance formulas, gameplay systems, networking (if applicable)

## Forbidden Patterns

<!-- Add patterns that should never appear in this project's codebase -->
- [None configured yet — add as architectural decisions are made]

## Allowed Libraries / Addons

<!-- Add approved third-party dependencies here -->
- `phaser` 4.2.1 — 2D game framework (chosen by the user, 2026-12-24)

## Architecture Decisions Log

<!-- Quick reference linking to full ADRs in docs/architecture/ -->
- [No ADRs yet — use /architecture-decision to create one]

## Engine Specialists

<!-- Written by /setup-engine when engine is configured. -->
<!-- Read by /code-review, /architecture-decision, /architecture-review, and team skills -->
<!-- to know which specialist to spawn for engine-specific validation. -->

- **Primary**: none — Web has no engine specialist; `lead-programmer` against `docs/engine-reference/web/`
- **Language/Code Specialist**: lead-programmer
- **Shader Specialist**: lead-programmer
- **UI Specialist**: lead-programmer
- **Additional Specialists**: none
- **Routing Notes**: Check Phaser API calls against `docs/engine-reference/web/phaser.md`: models write Phaser 3 by default.

### File Extension Routing

<!-- Skills use this table to select the right specialist per file type. -->
<!-- If a row says [TO BE CONFIGURED], fall back to Primary for that file type. -->

| File Extension / Type | Specialist to Spawn |
|-----------------------|---------------------|
| Game code (primary language) | lead-programmer |
| Shader / material files | lead-programmer |
| UI / screen files | lead-programmer |
| Scene / prefab / level files | lead-programmer |
| Native extension / plugin files | lead-programmer |
| General architecture review | lead-programmer |
