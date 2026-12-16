# AGENTS.md — Working agreements for this repo

Standing instructions for any Copilot session working on this project:

## Working agreements

1. **Rubber-duck before concluding.** When asked to analyze, think, or postulate
   (math concepts, curriculum sequencing, app design, bug causes), make the reasoning
   chain explicit and check each step before presenting a conclusion. State the
   evidence, the inference, and what would falsify it. Do not present speculation
   as fact — label postulates as postulates.
2. **Verify, don't assume.** Before claiming something works (a mode, a screen, a
   deploy), actually run it or read the code path that produces it.
3. **Surgical changes.** This is a vanilla HTML/CSS/JS app with no build step and
   no dependencies. Keep it that way unless explicitly asked otherwise.
4. **Never loop on verification.** Verify each change **once** — do not re-run the
   same syntax check, smoke test, or page inspection in a loop, and do not
   re-verify something already confirmed in the current task. If a check passes
   or a second identical attempt fails, stop and report the result. When asked
   for a status, report the current state decisively and move to the next
   incomplete step — no spinning on baseless re-checks.
5. **Touch-first usability.** The primary device is an Android phone. Interactive
   controls need ≥44px touch targets, and any canvas/graphing interaction must
   have a non-drag fallback (the coordinate stepper panel).

## Project context

- **Audience:** a 13-year-old in an *integrated accelerated* Math 7/8 class
  ("INTEGRATED MATH 7/8 A" on Infinite Campus, textbook appears to be Big Ideas
  Math–style: "Wkst" page refs, "Topic #" numbering).
- **Confirmed covered so far (school year 2026–27, Q1):**
  - Topic 1: Rigid Motions (test 9/20)
  - Topic 2: Dilations (test 10/9)
  - Transformations, then slopes/linear equations (Q3, Dec 2026)
- **Postulated upcoming units (to be confirmed against the school's scope & sequence):**
  linear equations & graphing, systems of equations, functions/notation,
  congruence, similarity, Pythagorean theorem/distance, area & volume,
  statistics & probability.
- **Gamification:** XP, streaks, speed bonuses, 10 levels, 15 badges, 12 avatars,
  parent-configurable Reward Vault (real-world rewards, claimed in person).

## Architecture notes (for future sessions)

- `js/store.js` — SQStore: localStorage key `slopequest.v1`; XP/level math
  (levels 1–10, Slope Rookie → Slope Legend), daily streaks.
- `js/questions.js` — SQQuestions: `genLine(level)`, `equationText`,
  `slopeText`, `interceptText`, `parseNum`, MC builders (`mc2slopes`,
  `mc2intercept`, `mc2equation`, `mcFromPoints`), `buildOptions` (dedupes).
  BASIC slopes [-3..3]; FRACS pairs up to 3. Systems helpers: `genSystem(level)`
  (two distinct integer slopes, solution in −4..4, |b|≤7), `coordText`,
  `sysFindOptions` / `sysPointOptions` (4 unique options via `finishOptions`).
- `js/graph.js` — SQGraph: canvas renderer, −8..8 range, 0.5-unit snap,
  `setTarget(line, showPts)`, `getPoints`/`getTarget`, pointer-drag points,
  `setPoint(index, x, y)` / `setOnPoint(fn)` (stepper ↔ canvas sync, notify on
  change), `setSystemLines(a,b)` (draw two labeled target lines A/B),
  `setDrawMode("dual")` (4-point two-line drawing), `setReadonly(true)`
  (view-only grid, used for solution graphs in the review section).
- `js/main.js` — screens & modes: graph/code/system/fire/boss; `timerFor`
  (fire=15s, boss=20s, system=0); results, vault, profile, level-up overlay, toasts.
  Systems mode: `sysLegend` (equation chips), `checkSysGraph` (validate drawn lines).
  Touch usability: `buildStepperPanel(pointCount, labels)` renders ±0.5 stepper
  buttons synced with the canvas. Learning aids: `renderSolutionGraph`,
  `reviewCard`/`reviewPromptHTML`/`answerText` powers the Review Misses section;
  `submitAnswer(correct, ms, review)` pushes missed questions (with the correct
  answer + graph specs) onto `S.history` for end-of-round review.
- Deploy: push to `main` → GitHub Pages serves `https://shankarajay1.github.io/math-learning-app/`.
  Repo must stay **public** for free Pages.

## Testing

- Syntax check: `node --check js/*.js` (run per file).
- Logic smoke tests: load modules with `vm.runInThisContext(fs.readFileSync(...))`
  (plain `eval`/`require` won't attach `var` globals).
