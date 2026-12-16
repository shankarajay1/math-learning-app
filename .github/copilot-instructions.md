# Copilot instructions — math-learning-app (Slope Quest)

Full context lives in [`AGENTS.md`](../AGENTS.md) at the repo root — read it first.
It covers project context, architecture notes, and working agreements.

## Non-negotiables

- **Vanilla HTML/CSS/JS only.** No build step, no frameworks, no npm dependencies.
  Keep it that way unless explicitly asked otherwise.
- **Mobile-first touch UI.** The primary device is an Android phone: every
  interactive control needs ≥44px touch targets, and canvas interactions must
  have a non-drag fallback (see the coordinate stepper panel in `js/main.js`).
- **Math rendering.** Any user-facing math uses the existing fraction formatting
  helpers (`slopeText`, `interceptText`, `coordText` in `js/questions.js`).
  Fractional slopes must render in full, e.g. `y = (1/2)x + 3` — never drop the
  denominator.

## Verification rules

- Syntax check with `node --check js/<file>.js` per changed file.
- Logic smoke tests: load modules with `vm.runInThisContext` (the modules are
  IIFEs attaching `var` globals; plain `eval`/`require` won't work).
- **Verify each change once.** Never re-run the same check in a loop or
  re-verify something already confirmed. If a check passes or a second identical
  attempt fails, stop and report the result.

## Architecture at a glance

| File | Module | Role |
|---|---|---|
| `js/store.js` | `SQStore` | localStorage `slopequest.v1`; XP/levels/streaks |
| `js/questions.js` | `SQQuestions` | line/system generators, equation formatting, MC options |
| `js/graph.js` | `SQGraph` | canvas renderer, −8..8, 0.5 snap, drag + stepper API |
| `js/game.js` | `SQGame` | XP math, timers, badges |
| `js/main.js` | (IIFE) | screens, modes, stepper panel, review-misses UI |

Deploy: pushing to `main` publishes via GitHub Pages at
`https://shankarajay1.github.io/math-learning-app/`. The repo must stay public.