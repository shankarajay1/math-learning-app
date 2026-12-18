# 🎯 Slope Quest

A gamified slope & linear-equation practice game for 7th-grade challenge math.
Built with plain HTML/CSS/JS — no build step, no dependencies. Hosted on GitHub Pages.

## 🎮 Game modes

| Mode | What it does |
|---|---|
| 🎯 **Graph It** | Draw lines from an equation by tapping points on the grid |
| 🔍 **Crack the Code** | Find the slope & y-intercept of a hidden line |
| 🔀 **Crossfire** | Two lines, one point — solve the system of equations |
| ⚡ **Quick Fire** | 8 rounds vs the clock (15s per question) |
| 🐉 **Boss Battle** | Everything mixed, +50 XP bonus |

## 📱 Touch-friendly graphing

On a phone, a fingertip covers ~2 grid units, so dragging a point to an exact
coordinate is hard. Slope Quest adds a **coordinate stepper** below the canvas
for precise point entry:

- **+/- buttons** nudge one coordinate at a time in 0.5 steps (matching the grid's snap)
- **Live sync** — the stepper and canvas update each other in both directions
- **Works for all graphing modes** — draw lines, graph systems, crack the code

The stepper is especially useful on Android phones where the grid unit is ~24px
(vs Android's 48px minimum touch target).

## 📚 Review misses

After each round, the results screen shows a **Review Misses** section with:

- **Your answer vs correct** — side-by-side comparison for each missed question
- **Static solution graph** — draws the correct line(s) so you can see what the
  answer should have looked like
- **Your line (dashed)** — for graphing modes, shows your wrong line in red dashed
  next to the correct line in gold

This helps you understand where you went wrong and learn from your mistakes
before moving on to the next round.

## 🏆 Gamification

- **XP & levels** — 10 ranks from *Slope Rookie* to *Slope Legend*
- **Adaptive difficulty** — questions are drawn at your current level, then the
  tier ramps *within* each round: every correct answer climbs the tier one step,
  every wrong answer steps it down. The live tier shows in the play HUD (⚡ Tier N).
- **Randomized questions** — fresh lines every round, with per-round dedupe so no
  duplicate equations appear twice in the same session
- **Streaks** — consecutive correct answers earn bonus XP; speed bonus for fast answers (<3s)
- **Badges** — 15 badges (First Correct, Hot Streak, Century, Level 50, …)
- **Reward Vault** — real-world rewards unlocked at XP thresholds.
  Parents configure the rewards and claim them in person (see below).
- **Avatars** — 12 unlocked by XP
- **Daily streaks** — keep the 🔥 alive

All progress is saved in the browser's `localStorage` (key `slopequest.v1`).

## ⚙️ Configuring the Reward Vault

Open the app → 🏆 **Reward Vault** → **＋ Add a reward**.
Enter a reward name, the XP needed to unlock it, and an emoji.
When a reward unlocks, the app tells your kid to show a grown-up to claim it!

## 🚀 Running locally

No install needed — any static server works:

```bash
# Python 3
python3 -m http.server 8765
# then open http://localhost:8765
```

Or just open `index.html` directly in a browser (works on `file://` too).

## 📁 Project structure

```
slope-quest/
├── index.html       # shell + screen templates
├── css/style.css    # dark theme, animations, responsive layout
└── js/
    ├── store.js     # SQStore — localStorage persistence, levels, daily streaks
    ├── questions.js # SQQuestions — line generators, equation formatting, MC builders
    ├── graph.js     # SQGraph — canvas grid renderer, point dragging
    ├── game.js      # SQGame — XP, streaks, timers, badges
    └── main.js      # screens, game modes, results, vault, profile
```

## 🧠 Math covered

- Slope as **rise ÷ run** between two points
- Slope–intercept form \(y = mx + b\)
- Positive, negative, zero, and fractional slopes
- Converting between a graph, an equation, and two points
- **Systems of equations** — finding the point where two lines cross (Crossfire mode)

## 🌱 Adding more concepts

The question engine is data-driven. To add new concept (e.g. parallel lines,
systems of equations):

1. Add a generator to `js/questions.js` (returns `{ type, title, eq, options, correct }`)
2. Register a new mode in `buildQuestions()` in `js/main.js`
3. Style any new UI in `css/style.css`
