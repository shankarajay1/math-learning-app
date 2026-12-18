"use strict";
(function () {
  var app = document.getElementById("app");
  var S = null; // active round session

  var MODES = [
    { id: "graph", emoji: "\u{1F3AF}", name: "Graph It", desc: "Draw lines from an equation" },
    { id: "code", emoji: "\u{1F50D}", name: "Crack the Code", desc: "Find the equation behind a graph" },
    { id: "system", emoji: "\u{1F500}", name: "Crossfire", desc: "Two lines, one point — solve the system" },
    { id: "fire", emoji: "\u26A1", name: "Quick Fire", desc: "8 rounds vs the clock" },
    { id: "boss", emoji: "\u{1F409}", name: "Boss Battle", desc: "Everything mixed. +50 XP bonus!" }
  ];

  var AVATARS = [
    { e: "\u{1F680}", need: 0 }, { e: "\u{1F63A}", need: 0 }, { e: "\u{1F436}", need: 0 },
    { e: "\u{1F98A}", need: 50 }, { e: "\u{1F43C}", need: 50 }, { e: "\u{1F981}", need: 100 },
    { e: "\u{1F42F}", need: 100 }, { e: "\u{1F984}", need: 200 }, { e: "\u{1F409}", need: 300 },
    { e: "\u{1F47D}", need: 300 }, { e: "\u{1F916}", need: 500 }, { e: "\u{1F451}", need: 750 }
  ];

  var BADGE_META = {
    first_correct: ["\u{1F3AF}", "First Correct"],
    half_century: ["\u{1F396}\uFE0F", "50 Correct"],
    century: ["\u{1F4AF}", "Century"],
    streak3: ["\u{1F525}", "Hot Streak 3"],
    streak5: ["\u{1F525}", "On Fire 5"],
    streak10: ["\u{1F30B}", "Unstoppable 10"],
    xp100: ["\u2B50", "100 XP"],
    xp500: ["\u{1F31F}", "500 XP"],
    xp1000: ["\u{1F3C6}", "1000 XP"],
    player_50: ["\u{1F3AE}", "50 Solved"],
    player_100: ["\u{1F579}\uFE0F", "100 Solved"],
    level5: ["\u{1F6E1}\uFE0F", "Level 5"],
    level10: ["\u2694\uFE0F", "Level 10"],
    level25: ["\u{1F5E1}\uFE0F", "Level 25"],
    level50: ["\u{1F432}", "Level 50"]
  };

  // ---------- helpers ----------
  function el(tag, cls, html) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  }

  function screen() {
    var s = el("div", "screen active");
    app.innerHTML = "";
    app.appendChild(s);
    return s;
  }

  var toastEl = null, toastTimer = null;
  function toast(msg, gold) {
    if (!toastEl) {
      toastEl = el("div", "toast");
      toastEl.setAttribute("role", "status");
      toastEl.setAttribute("aria-live", "polite");
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.toggle("gold", !!gold);
    toastEl.classList.remove("show");
    void toastEl.offsetWidth;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  function freshScreen() { SQGame.stopTimer(); S = null; }

  // ---------- splash screen ----------
  function showSplash() {
    freshScreen();
    var s = screen();
    s.className = "screen active splash-screen";
    
    var splash = el("div", "splash-content");
    
    var logo = el("div", "splash-logo", "📈");
    splash.appendChild(logo);
    
    var title = el("h1", "splash-title", "SLOPE QUEST");
    splash.appendChild(title);
    
    var tagline = el("p", "splash-tagline", "Master slopes, lines, and systems of equations!");
    splash.appendChild(tagline);
    
    var unitsSection = el("div", "splash-units");
    var unitsTitle = el("h2", "splash-units-title", "📚 Units Covered");
    unitsSection.appendChild(unitsTitle);
    
    var unitsList = [
      "• Rigid Motions & Transformations",
      "• Slope & Linear Equations", 
      "• Systems of Equations",
      "• Graphing & Coordinate Geometry"
    ];
    
    unitsList.forEach(function(text) {
      var item = el("div", "splash-unit-item", text);
      unitsSection.appendChild(item);
    });
    
    splash.appendChild(unitsSection);
    
    var startBtn = el("button", "primary-btn splash-start", "Start Quest 🚀");
    startBtn.addEventListener("click", function() {
      showMenu();
    });
    splash.appendChild(startBtn);
    
    var footer = el("p", "splash-footer", "Double-entry junior math, 2026–27");
    splash.appendChild(footer);
    
    s.appendChild(splash);
  }

  // ---------- menu ----------
  function showMenu() {
    freshScreen();
    var s = screen();
    var hero = el("div", "menu-hero");
    hero.appendChild(el("div", "logo", "SLOPE QUEST"));
    hero.appendChild(el("p", "tagline", "Rise over run. Conquer math. Earn rewards."));
    s.appendChild(hero);

    var grid = el("div", "mode-grid");
    MODES.forEach(function (m) {
      var card = el("button", "mode-card" + (m.id === "boss" ? " boss" : ""));
      card.appendChild(el("div", "mode-emoji", m.emoji));
      card.appendChild(el("div", "mode-name", m.name));
      card.appendChild(el("div", "mode-desc", m.desc));
      card.addEventListener("click", function () { startRound(m.id); });
      grid.appendChild(card);
    });
    s.appendChild(grid);

    var foot = el("div", "menu-footer");
    var vaultBtn = el("button", "pill-btn", "\u{1F3C6} Reward Vault");
    vaultBtn.addEventListener("click", showVault);
    var profBtn = el("button", "pill-btn", "\u{1F47E} Profile");
    profBtn.addEventListener("click", showProfile);
    foot.appendChild(vaultBtn);
    foot.appendChild(profBtn);
    s.appendChild(foot);
  }

  // ---------- adaptive difficulty & question builders ----------
  // Difficulty is anchored to the student's XP level at round start, then ramps
  // WITHIN the round: every correct answer raises the tier by one step, and
  // every wrong answer decays it by one step (gradual — never a full reset).
  // Questions are generated lazily, one at a time, so each new question uses
  // the tier earned by answers so far. Per-round dedupe keeps every line unique.
  var ROUND_COUNTS = { graph: 5, code: 5, fire: 8, system: 6, boss: 5 };

  function lineKey(ln) { return ln.mNum + "/" + ln.mDen + "|" + ln.b; }
  function sysKey(sys) { return lineKey(sys.a) + "#" + lineKey(sys.b); }

  function genUniqueLine(lv) {
    var ln = SQQuestions.genLine(lv), tries = 0;
    while (S.used[lineKey(ln)] && tries < 30) { ln = SQQuestions.genLine(lv); tries++; }
    S.used[lineKey(ln)] = true;
    return ln;
  }

  function genUniqueSystem(lv) {
    var sys = SQQuestions.genSystem(lv), tries = 0;
    while (S.used[sysKey(sys)] && tries < 30) { sys = SQQuestions.genSystem(lv); tries++; }
    S.used[sysKey(sys)] = true;
    return sys;
  }

  function effLevel() {
    if (!S) return SQGame.getLevel().level;
    return Math.max(1, Math.min(10, S.base + S.momentum));
  }

  function makeQuestion(mode, i, lv) {
    if (mode === "graph") {
      return { type: "draw", line: genUniqueLine(lv) };
    }
    if (mode === "code") {
      return { type: "decode", line: genUniqueLine(lv) };
    }
    if (mode === "fire") {
      var kinds = ["slope", "intercept", "equation"];
      var kind = kinds[i % 3];
      if (kind === "slope") {
        var ln = genUniqueLine(lv);
        var mc = SQQuestions.mc2slopes(ln);
        return { type: "mc", title: "What is the slope of this line?", eq: SQQuestions.equationText(ln), options: mc.options, correct: mc.correct };
      }
      if (kind === "intercept") {
        var ln2 = genUniqueLine(lv);
        var mi = SQQuestions.mc2intercept(ln2);
        return { type: "mc", title: "What is the y-intercept of this line?", eq: SQQuestions.equationText(ln2), options: mi.options, correct: mi.correct };
      }
      // "Which equation matches this description?" — pick a target line, then
      // build slope/intercept dummies. Regenerate on a duplicate target.
      var targetLn, tries = 0;
      do {
        var b = Math.floor(Math.random() * 7) - 3;
        var m = (Math.floor(Math.random() * 5) - 2) || 1;
        targetLn = { mNum: m, mDen: 1, b: b };
        tries++;
      } while (S.used[lineKey(targetLn)] && tries < 30);
      S.used[lineKey(targetLn)] = true;
      var tEq = SQQuestions.equationText(targetLn);
      var opts = [tEq];
      var dummies = [
        { mNum: targetLn.mNum, mDen: 1, b: targetLn.b + 2 },
        { mNum: -targetLn.mNum, mDen: 1, b: targetLn.b },
        { mNum: targetLn.mNum, mDen: 2, b: targetLn.b }
      ];
      dummies.forEach(function (d) {
        var txt = SQQuestions.equationText(d);
        if (txt !== tEq && opts.indexOf(txt) < 0) opts.push(txt);
      });
      var guard = 1;
      while (opts.length < 4) {
        var t2 = SQQuestions.equationText({ mNum: guard, mDen: 1, b: -guard });
        if (t2 !== tEq && opts.indexOf(t2) < 0) opts.push(t2);
        guard++;
      }
      // shuffle
      opts = opts.map(function (v) { return { v: v, r: Math.random() }; }).sort(function (a, b2) { return a.r - b2.r; }).map(function (o) { return o.v; });
      return { type: "mc", title: "Which equation matches this description?", eq: "slope " + SQQuestions.slopeText(targetLn) + ", y-int " + SQQuestions.interceptText(targetLn), options: opts, correct: tEq };
    }
    if (mode === "system") {
      var kindsS = ["sysgraph", "sysfind", "syspoint"];
      var kindS = kindsS[i % 3];
      var sys = genUniqueSystem(lv);
      if (kindS === "sysgraph") {
        return { type: "sysgraph", lineA: sys.a, lineB: sys.b, x0: sys.x0, y0: sys.y0 };
      }
      if (kindS === "sysfind") {
        var fo = SQQuestions.sysFindOptions(sys);
        return { type: "sysfind", title: "Where do lines A & B cross?", lineA: sys.a, lineB: sys.b, x0: sys.x0, y0: sys.y0, options: fo.options, correct: fo.correct };
      }
      var po = SQQuestions.sysPointOptions(sys);
      return { type: "syspoint", title: "Which point is the solution to this system?", lineA: sys.a, lineB: sys.b, x0: sys.x0, y0: sys.y0, options: po.options, correct: po.correct };
    }
    // boss: cycle through every sub-mode, one question each
    var pool2 = ["graph", "code", "system", "fire"];
    return makeQuestion(pool2[i % pool2.length], 0, lv);
  }

  // ---------- round / play ----------
  function startRound(mode) {
    SQGame.stopTimer();
    S = {
      mode: mode, qs: [], idx: 0, correct: 0,
      total: ROUND_COUNTS[mode] || 5,
      base: SQGame.getLevel().level,
      momentum: 0,
      used: {},
      xp0: SQGame.getState().xp,
      newBadges: [], tierUnlocked: [],
      history: []
    };
    renderPlay();
  }

  function timerFor(mode) {
    if (mode === "fire") return 15;
    if (mode === "boss") return 20;
    return 0;
  }

  function renderPlay() {
    var s = screen();
    var top = el("div", "play-top");
    var back = el("button", "icon-btn", "\u2715");
    back.title = "Quit";
    back.setAttribute("aria-label", "Quit");
    back.addEventListener("click", showMenu);
    top.appendChild(back);
    var prog = el("div", "play-progress");
    var fill = el("div", "progress-fill");
    prog.appendChild(fill);
    top.appendChild(prog);
    var secs = timerFor(S.mode);
    var timerEl = el("span", "play-timer", secs ? "\u23F1 " + secs : "");
    timerEl.id = "play-timer";
    top.appendChild(timerEl);
    var tierEl = el("span", "tier-chip", "\u26A1 Tier " + effLevel());
    tierEl.id = "tier-chip";
    tierEl.title = "Difficulty tier — answers correctly to climb, wrong answers step it down";
    top.appendChild(tierEl);
    s.appendChild(top);

    var stage = el("div", "q-stage");
    s.appendChild(stage);

    fill.style.transform = "scaleX(" + (S.idx / S.total) + ")";
    renderQuestion(stage);
  }

  function sysLegend(lineA, lineB) {
    var leg = el("div", "sys-legend");
    leg.appendChild(el("span", "eq-a", "A: " + SQQuestions.equationText(lineA)));
    leg.appendChild(el("span", "eq-b", "B: " + SQQuestions.equationText(lineB)));
    return leg;
  }

  // ---------- coordinate stepper (touch-friendly precise point entry) ----------
  // On a phone a fingertip covers ~2 grid units, so dragging a point to an exact
  // spot is hard. These +/- steppers nudge one coordinate at a time in 0.5 steps
  // (matching the grid's snap) and stay in sync with the canvas both ways.
  function fmtCoord(v) {
    var r = Math.round(v * 2) / 2;
    return (r % 1 === 0) ? String(r) : r.toFixed(1);
  }

  function buildStepperPanel(pointCount, labels) {
    var panel = el("div", "stepper-panel");
    panel.setAttribute("role", "group");
    panel.setAttribute("aria-label", "Coordinate stepper");
    var valEls = [];

    function adjust(idx, axis, delta) {
      var pts = SQGraph.getPoints();
      var p = pts[idx] || [0, 0];
      var nx = axis === "x" ? p[0] + delta : p[0];
      var ny = axis === "y" ? p[1] + delta : p[1];
      nx = Math.max(-8, Math.min(8, nx));
      ny = Math.max(-8, Math.min(8, ny));
      SQGraph.setPoint(idx, nx, ny);
    }

    for (var i = 0; i < pointCount; i++) {
      var row = el("div", "stepper-row");
      var lbl = el("span", "stepper-label");
      var meta = (labels && labels[i]) || {};
      lbl.textContent = meta.label || ("Pt " + (i + 1));
      if (meta.color) lbl.style.color = meta.color;
      row.appendChild(lbl);

      ["x", "y"].forEach(function (axis) {
        var grp = el("div", "stepper-group");
        var minus = el("button", "step-btn", "\u2212");
        var val = el("span", "step-val");
        var plus = el("button", "step-btn", "+");
        minus.addEventListener("click", function () { adjust(i, axis, -0.5); });
        plus.addEventListener("click", function () { adjust(i, axis, 0.5); });
        grp.appendChild(minus); grp.appendChild(val); grp.appendChild(plus);
        row.appendChild(grp);
        valEls.push({ axis: axis, el: val, idx: i });
      });

      panel.appendChild(row);
    }

    function refresh() {
      var pts = SQGraph.getPoints();
      for (var k = 0; k < valEls.length; k++) {
        var v = valEls[k];
        var p = pts[v.idx] || [0, 0];
        v.el.textContent = fmtCoord(v.axis === "x" ? p[0] : p[1]);
      }
    }

    refresh();
    return { el: panel, refresh: refresh };
  }

  // ---------- static solution graph (for the review screen) ----------
  // Draws the correct line(s) on a standalone canvas so a student can see what
  // the answer should have looked like. Independent of the interactive SQGraph.
  // specs: [{ line, color, label, dashed, showPts }]; markPoint: [x, y] or null.
  function renderSolutionGraph(container, specs, markPoint) {
    var wrap = el("div", "canvas-wrap solution-graph");
    var cv = el("canvas");
    cv.setAttribute("role", "img");
    cv.setAttribute("aria-label", "Solution graph");
    var size = 300;
    cv.width = size; cv.height = size;
    wrap.appendChild(cv);
    container.appendChild(wrap);

    var ctx = cv.getContext("2d");
    var W = size, H = size;
    var scale = W / 16, ox = W / 2, oy = H / 2;
    function X(x) { return ox + x * scale; }
    function Y(y) { return oy - y * scale; }

    ctx.strokeStyle = "#1a1f3d";
    ctx.lineWidth = 1;
    for (var i = -8; i <= 8; i++) {
      ctx.beginPath(); ctx.moveTo(X(i), 0); ctx.lineTo(X(i), H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, Y(i)); ctx.lineTo(W, Y(i)); ctx.stroke();
    }
    ctx.strokeStyle = "#39406e";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X(0), 0); ctx.lineTo(X(0), H); ctx.stroke();
    ctx.fillStyle = "#9aa3c7";
    ctx.font = "10px sans-serif";
    ctx.textAlign = "center";
    for (var j = -8; j <= 8; j += 2) {
      if (j === 0) continue;
      ctx.fillText(String(j), X(j), Y(0) + 12);
      ctx.fillText(String(j), X(0) - 12, Y(j) + 3);
    }

    specs.forEach(function (spec) {
      var ln = spec.line;
      var m = ln.mNum / ln.mDen;
      ctx.strokeStyle = spec.color;
      ctx.lineWidth = spec.width || 3;
      if (spec.dashed) ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(X(-8.5), Y(m * -8.5 + ln.b));
      ctx.lineTo(X(8.5), Y(m * 8.5 + ln.b));
      ctx.stroke();
      ctx.setLineDash([]);
      if (spec.label) {
        ctx.fillStyle = spec.color;
        ctx.font = "bold 12px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(spec.label, X(0.4), Y(ln.b) - 6);
      }
      if (spec.showPts) {
        var pts = [[0, ln.b], [ln.mDen, ln.mNum + ln.b]];
        pts.forEach(function (p) {
          ctx.beginPath();
          ctx.arc(X(p[0]), Y(p[1]), 5, 0, 2 * Math.PI);
          ctx.fillStyle = spec.color;
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2;
          ctx.stroke();
        });
      }
    });

    if (markPoint) {
      ctx.beginPath();
      ctx.arc(X(markPoint[0]), Y(markPoint[1]), 6, 0, 2 * Math.PI);
      ctx.fillStyle = "#ffc94d";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    return wrap;
  }

  function renderQuestion(stage) {
    stage.innerHTML = "";
    var q = S.qs[S.idx] || (S.qs[S.idx] = makeQuestion(S.mode, S.idx, effLevel()));
    S.qStart = Date.now();

    var prompt = el("div", "question-prompt");
    var area = el("div", "answer-area");
    var feedback = el("div", "feedback hidden");
    feedback.setAttribute("aria-live", "polite");

    if (q.type === "draw") {
      prompt.appendChild(el("div", null, "Draw this line on the grid:"));
      prompt.appendChild(el("div", "eq", SQQuestions.equationText(q.line)));
      prompt.appendChild(el("div", "hint", "Tap two points on the grid, or use the +/− buttons to place them exactly."));
      var wrap = el("div", "canvas-wrap");
      var cv = el("canvas");
      cv.setAttribute("role", "img");
      cv.setAttribute("aria-label", "Graph grid");
      cv.width = 480; cv.height = 480;
      wrap.appendChild(cv);
      area.appendChild(wrap);
      var stepper = buildStepperPanel(2, [
        { color: "#4f8cff", label: "Pt 1" },
        { color: "#4f8cff", label: "Pt 2" }
      ]);
      area.appendChild(stepper.el);
      var btnRow = el("div", "input-row");
      var clearBtn = el("button", "ghost-btn", "\u{1F9F} Clear");
      clearBtn.style.flex = "0 0 auto";
      clearBtn.addEventListener("click", function () { SQGraph.clear(); stepper.refresh(); });
      btnRow.appendChild(clearBtn);
      var checkBtn = el("button", "primary-btn", "Check \u2714");
      checkBtn.style.flex = "2 0 0";
      checkBtn.addEventListener("click", function () { checkDraw(q, feedback, area); });
      btnRow.appendChild(checkBtn);
      area.appendChild(btnRow);
      stage.appendChild(prompt);
      stage.appendChild(area);
      stage.appendChild(feedback);
      SQGraph.init(cv);
      SQGraph.setTarget(null, false);
      SQGraph.setOnPoint(function (n) {
        stepper.refresh();
        if (n === 2) {
          var pts = SQGraph.getPoints();
          var ln = SQQuestions.pointsToLine([pts[0], pts[1]]);
          if (ln) {
            feedback.classList.remove("hidden", "good", "bad");
            feedback.classList.add("good");
            feedback.innerHTML = "Slope = rise/run = " + SQQuestions.slopeText(ln) + " &nbsp;\u2022&nbsp; y-int = " + SQQuestions.interceptText(ln);
          }
        }
      });
    } else if (q.type === "decode") {
      prompt.appendChild(el("div", null, "A line is hiding on the grid. Crack the code!"));
      prompt.appendChild(el("div", "hint", "Use the two marked points. Slope = rise \u00F7 run."));
      var wrap2 = el("div", "canvas-wrap");
      var cv2 = el("canvas");
      cv2.setAttribute("role", "img");
      cv2.setAttribute("aria-label", "Graph grid");
      cv2.width = 480; cv2.height = 480;
      wrap2.appendChild(cv2);
      area.appendChild(wrap2);
      var row = el("div", "input-row");
      row.appendChild(el("label", null, "y ="));
      var mIn = el("input", "num-input");
      mIn.placeholder = "slope";
      mIn.autocomplete = "off";
      row.appendChild(mIn);
      row.appendChild(el("label", null, "x +"));
      var bIn = el("input", "num-input");
      bIn.placeholder = "y-int";
      bIn.autocomplete = "off";
      row.appendChild(bIn);
      area.appendChild(row);
      var goBtn = el("button", "primary-btn", "Decode \u{1F513}");
      goBtn.addEventListener("click", function () { checkDecode(q, mIn, bIn, feedback, area); });
      [mIn, bIn].forEach(function (inp) {
        inp.addEventListener("keydown", function (ev) {
          if (ev.key === "Enter") { ev.preventDefault(); goBtn.click(); }
        });
      });
      area.appendChild(goBtn);
      stage.appendChild(prompt);
      stage.appendChild(area);
      stage.appendChild(feedback);
      SQGraph.init(cv2);
      SQGraph.setTarget(q.line, true);
    } else if (q.type === "sysgraph") {
      prompt.appendChild(el("div", null, "Graph this system:"));
      prompt.appendChild(sysLegend(q.lineA, q.lineB));
      prompt.appendChild(el("div", "hint", "Tap 2 points for line A (blue), then 2 for line B (green) — or use the +/− buttons."));
      var wrapS = el("div", "canvas-wrap");
      var cvS = el("canvas");
      cvS.setAttribute("role", "img");
      cvS.setAttribute("aria-label", "Graph grid");
      cvS.width = 480; cvS.height = 480;
      wrapS.appendChild(cvS);
      area.appendChild(wrapS);
      var stepperS = buildStepperPanel(4, [
        { color: "#4f8cff", label: "A1" },
        { color: "#4f8cff", label: "A2" },
        { color: "#3ddc84", label: "B1" },
        { color: "#3ddc84", label: "B2" }
      ]);
      area.appendChild(stepperS.el);
      var btnRowS = el("div", "input-row");
      var clearBtnS = el("button", "ghost-btn", "\u{1F9F} Clear");
      clearBtnS.style.flex = "0 0 auto";
      clearBtnS.addEventListener("click", function () { SQGraph.clear(); stepperS.refresh(); });
      btnRowS.appendChild(clearBtnS);
      var checkBtnS = el("button", "primary-btn", "Check \u2714");
      checkBtnS.style.flex = "2 0 0";
      checkBtnS.addEventListener("click", function () { checkSysGraph(q, feedback); });
      btnRowS.appendChild(checkBtnS);
      area.appendChild(btnRowS);
      stage.appendChild(prompt);
      stage.appendChild(area);
      stage.appendChild(feedback);
      SQGraph.init(cvS);
      SQGraph.setDrawMode("dual");
      SQGraph.setOnPoint(function (n) {
        stepperS.refresh();
        if (n === 2) {
          var pts = SQGraph.getPoints();
          var ln = SQQuestions.pointsToLine([pts[0], pts[1]]);
          feedback.classList.remove("hidden", "good", "bad");
          feedback.classList.add("good");
          feedback.innerHTML = ln
            ? "Line A: slope <b>" + SQQuestions.slopeText(ln) + "</b> &nbsp;\u2022&nbsp; y-int <b>" + SQQuestions.interceptText(ln) + "</b> &mdash; now tap 2 points for line B"
            : "Line A locked in &mdash; now tap 2 points for line B";
        } else if (n === 4) {
          feedback.classList.remove("hidden", "good", "bad");
          feedback.classList.add("good");
          feedback.innerHTML = "Both lines in &mdash; hit <b>Check</b>!";
        }
      });
    } else if (q.type === "sysfind" || q.type === "syspoint") {
      prompt.appendChild(el("div", null, q.type === "sysfind"
        ? "Solve the system by graphing &mdash; where do the lines cross?"
        : "Solve the system &mdash; which point is the solution?"));
      prompt.appendChild(sysLegend(q.lineA, q.lineB));
      if (q.type === "sysfind") {
        var wrapF = el("div", "canvas-wrap");
        var cvF = el("canvas");
        cvF.setAttribute("role", "img");
        cvF.setAttribute("aria-label", "Graph grid");
        cvF.width = 480; cvF.height = 480;
        wrapF.appendChild(cvF);
        area.appendChild(wrapF);
        SQGraph.init(cvF);
        SQGraph.setTarget(null, false);
        SQGraph.setSystemLines(q.lineA, q.lineB);
        SQGraph.setReadonly(true);
      }
      var chipsF = el("div", "chip-row");
      q.options.forEach(function (opt) {
        var chip = el("button", "chip", opt);
        chip.addEventListener("click", function () { checkMC(q, opt, chip, chipsF, feedback); });
        chipsF.appendChild(chip);
      });
      area.appendChild(chipsF);
      stage.appendChild(prompt);
      stage.appendChild(area);
      stage.appendChild(feedback);
    } else {
      // multiple choice
      prompt.appendChild(el("div", null, q.title));
      if (q.eq) prompt.appendChild(el("div", "eq", q.eq));
      var chips = el("div", "chip-row");
      q.options.forEach(function (opt) {
        var chip = el("button", "chip", opt);
        chip.addEventListener("click", function () { checkMC(q, opt, chip, chips, feedback, area); });
        chips.appendChild(chip);
      });
      area.appendChild(chips);
      stage.appendChild(prompt);
      stage.appendChild(area);
      stage.appendChild(feedback);
    }

    var secs = timerFor(S.mode);
    if (secs) {
      SQGame.startTimer(secs, function () {
        feedback.classList.remove("hidden");
        feedback.classList.add("bad");
        feedback.innerHTML = "\u23F1 Time's up! The answer was <b>" + answerText(q) + "</b>";
        submitAnswer(false, 99999, { q: q, given: "(no answer \u2014 time's up)" });
      });
    }
  }

  function answerText(q) {
    if (q.type === "draw" || q.type === "decode") return SQQuestions.equationText(q.line);
    if (q.type === "sysgraph") {
      return "A: " + SQQuestions.equationText(q.lineA) + " &nbsp;&bull;&nbsp; B: " + SQQuestions.equationText(q.lineB);
    }
    return q.correct; // mc, sysfind, syspoint
  }

  function lockChips(chips, chosen, correct) {
    var kids = chips.querySelectorAll(".chip");
    for (var i = 0; i < kids.length; i++) {
      kids[i].disabled = true;
      if (kids[i].textContent === correct) kids[i].classList.add("correct");
      else if (kids[i] === chosen) kids[i].classList.add("wrong");
    }
  }

  function checkMC(q, opt, chip, chips, feedback) {
    var correct = opt === q.correct;
    lockChips(chips, chip, q.correct);
    feedback.classList.remove("hidden", "good", "bad");
    feedback.classList.add(correct ? "good" : "bad");
    feedback.innerHTML = correct
      ? "\u2705 NICE!"
      : "\u274C Nope \u2014 the answer was <b>" + q.correct + "</b>";
    submitAnswer(correct, Date.now() - S.qStart, { q: q, given: opt });
  }

  function checkDecode(q, mIn, bIn, feedback, area) {
    var mVal = SQQuestions.parseNum(mIn.value);
    var bVal = SQQuestions.parseNum(bIn.value);
    var m = q.line.mNum / q.line.mDen;
    var correct = mVal === m && bVal === q.line.b;
    mIn.disabled = true; bIn.disabled = true;
    feedback.classList.remove("hidden", "good", "bad");
    feedback.classList.add(correct ? "good" : "bad");
    if (correct) {
      feedback.innerHTML = "\u2705 CRACKED THE CODE! <b>" + SQQuestions.equationText(q.line) + "</b>";
    } else {
      feedback.innerHTML = "\u274C Nope \u2014 the code was <b>" + SQQuestions.equationText(q.line) + "</b>";
    }
    var givenTxt = "slope " + (mIn.value.trim() || "?") + ", y-int " + (bIn.value.trim() || "?");
    submitAnswer(correct, Date.now() - S.qStart, { q: q, given: givenTxt });
  }

  function checkDraw(q, feedback, area) {
    var pts = SQGraph.getPoints();
    if (pts.length < 2) {
      feedback.classList.remove("hidden", "good", "bad");
      feedback.classList.add("bad");
      feedback.innerHTML = "\u270B Tap two points first!";
      return;
    }
    var ln = SQQuestions.pointsToLine([pts[0], pts[1]]);
    var correct = ln && ln.mNum / ln.mDen === q.line.mNum / q.line.mDen && ln.b === q.line.b;
    feedback.classList.remove("hidden", "good", "bad");
    feedback.classList.add(correct ? "good" : "bad");
    feedback.innerHTML = correct
      ? "\u2705 PERFECT LINE! <b>" + SQQuestions.equationText(q.line) + "</b>"
      : "\u274C Not quite \u2014 your line has slope <b>" + (ln ? SQQuestions.slopeText(ln) : "?") + "</b> and y-int <b>" + (ln ? SQQuestions.interceptText(ln) : "?") + "</b>";
    var givenTxt = ln
      ? "slope " + SQQuestions.slopeText(ln) + ", y-int " + SQQuestions.interceptText(ln)
      : "a vertical line (undefined slope)";
    submitAnswer(correct, Date.now() - S.qStart, { q: q, given: givenTxt, givenLine: ln });
  }

  function checkSysGraph(q, feedback) {
    var pts = SQGraph.getPoints();
    if (pts.length < 4) {
      feedback.classList.remove("hidden", "good", "bad");
      feedback.classList.add("bad");
      feedback.innerHTML = "\u270B Tap 2 points for EACH line first!";
      return;
    }
    var lnA = SQQuestions.pointsToLine([pts[0], pts[1]]);
    var lnB = SQQuestions.pointsToLine([pts[2], pts[3]]);
    var okA = lnA && lnA.mNum / lnA.mDen === q.lineA.mNum / q.lineA.mDen && lnA.b === q.lineA.b;
    var okB = lnB && lnB.mNum / lnB.mDen === q.lineB.mNum / q.lineB.mDen && lnB.b === q.lineB.b;
    var correct = okA && okB;
    feedback.classList.remove("hidden", "good", "bad");
    feedback.classList.add(correct ? "good" : "bad");
    feedback.innerHTML = correct
      ? "\u2705 SYSTEM SOLVED! They cross at <b>" + SQQuestions.coordText(q.x0, q.y0) + "</b>"
      : "\u274C Line A " + (okA ? "\u2714" : "\u2718") + " &nbsp;Line B " + (okB ? "\u2714" : "\u2718") + " &mdash; check your slopes &amp; y-intercepts!";
    var givenTxt = "A: " + (lnA ? SQQuestions.slopeText(lnA) + ", y-int " + SQQuestions.interceptText(lnA) : "?") +
      " &bull; B: " + (lnB ? SQQuestions.slopeText(lnB) + ", y-int " + SQQuestions.interceptText(lnB) : "?");
    submitAnswer(correct, Date.now() - S.qStart, { q: q, given: givenTxt });
  }

  function submitAnswer(correct, ms, review) {
    SQGame.stopTimer();
    if (!correct && review) S.history.push(review);
    var prevLevel = SQGame.getLevel().level;
    SQGame.recordAnswer(correct, ms);
    SQGame.updateHUD();
    // adaptive tier: correct answers climb one step, wrong answers decay one step
    var prevTier = effLevel();
    S.momentum += correct ? 1 : -1;
    var newTier = effLevel();
    var tierEl = document.getElementById("tier-chip");
    if (tierEl) tierEl.textContent = "\u26A1 Tier " + newTier;
    if (newTier !== prevTier) {
      toast(correct ? "\u26A1 Difficulty up \u2014 Tier " + newTier : "\u2B07\uFE0F Difficulty down \u2014 Tier " + newTier, correct);
    }
    var newBadges = SQGame.checkBadges();
    newBadges.forEach(function (id) {
      var meta = BADGE_META[id] || ["\u{1F3C5}", id];
      toast("\u{1F396}\uFE0F Badge unlocked: " + meta[1], true);
    });
    if (correct) {
      S.correct++;
      toast("+XP \u2B50");
    }
    setTimeout(function () {
      S.idx++;
      if (S.idx >= S.qs.length) showResults();
      else {
        renderPlay();
        var newLevel = SQGame.getLevel().level;
        if (newLevel > prevLevel) showLevelUp(newLevel);
      }
    }, correct ? 900 : 1800);
  }

  // ---------- review missed questions ----------
  function reviewPromptHTML(q) {
    if (q.type === "draw") return "Graph this line:<br><b>" + SQQuestions.equationText(q.line) + "</b>";
    if (q.type === "decode") return "A line is hiding on the grid. Crack the code!";
    if (q.type === "sysgraph") {
      return "Graph this system:<br>A: <b>" + SQQuestions.equationText(q.lineA) + "</b><br>B: <b>" + SQQuestions.equationText(q.lineB) + "</b>";
    }
    if (q.type === "sysfind") return "Where do lines A &amp; B cross?";
    if (q.type === "syspoint") return "Which point is the solution to this system?";
    return (q.title || "Question") + (q.eq ? "<br><b>" + q.eq + "</b>" : "");
  }

  function reviewCard(entry) {
    var q = entry.q;
    var card = el("div", "review-card");

    var head = el("div", "review-head");
    head.appendChild(el("span", "review-mark", "\u2716"));
    head.appendChild(el("span", null, "Missed question"));
    card.appendChild(head);

    var prompt = el("div", "review-prompt");
    prompt.innerHTML = reviewPromptHTML(q);
    card.appendChild(prompt);

    var hasGraph = q.type === "draw" || q.type === "decode" || q.type === "sysgraph" ||
      q.type === "sysfind" || q.type === "syspoint";
    if (hasGraph) {
      var specs = [];
      var mark = null;
      if (q.type === "draw" || q.type === "decode") {
        specs.push({ line: q.line, color: "#ffc94d", label: "correct", showPts: true });
        if (entry.givenLine) specs.push({ line: entry.givenLine, color: "#ff5470", dashed: true, label: "your line" });
      } else {
        specs.push({ line: q.lineA, color: "#4f8cff", label: "A" });
        specs.push({ line: q.lineB, color: "#3ddc84", label: "B" });
        mark = (typeof q.x0 === "number") ? [q.x0, q.y0] : null;
      }
      var gwrap = el("div", "review-graph");
      renderSolutionGraph(gwrap, specs, mark);
      card.appendChild(gwrap);
    }

    var answers = el("div", "review-answers");
    var yourRow = el("div", "ra-row wrong");
    yourRow.appendChild(el("span", "ra-label", "Your answer"));
    yourRow.appendChild(el("span", "ra-val", entry.given || "?"));
    answers.appendChild(yourRow);
    var corRow = el("div", "ra-row right");
    corRow.appendChild(el("span", "ra-label", "Correct"));
    corRow.appendChild(el("span", "ra-val", answerText(q)));
    answers.appendChild(corRow);
    card.appendChild(answers);

    return card;
  }

  // ---------- results ----------
  function showResults() {
    SQGame.stopTimer();
    var st = SQGame.getState();
    var total = S.total;
    var xpGain = st.xp - S.xp0;
    var acc = Math.round((S.correct / total) * 100);
    var emoji = acc === 100 ? "\u{1F3C6}" : acc >= 80 ? "\u{1F389}" : acc >= 60 ? "\u2B50" : "\u{1F4AA}";
    var title = acc === 100 ? "FLAWLESS VICTORY" : acc >= 80 ? "RADICAL!" : acc >= 60 ? "NICE WORK" : "KEEP TRAINING";

    if (S.mode === "boss" && S.correct >= 4) {
      SQGame.addXP(50);
      toast("\u{1F409} BOSS DEFEATED! +50 bonus XP", true);
      xpGain += 50;
    }

    var s = screen();
    var card = el("div", "results-card");
    card.appendChild(el("div", "results-emoji", emoji));
    card.appendChild(el("h2", null, title));

    var stats = el("div", "results-stats");
    [["Correct", S.correct + "/" + total], ["XP Earned", "+" + xpGain], ["Best Streak", "\u{1F525}" + st.bestStreak]].forEach(function (pair) {
      var r = el("div", "rstat");
      r.appendChild(el("span", null, pair[1]));
      r.appendChild(el("label", null, pair[0]));
      stats.appendChild(r);
    });
    card.appendChild(stats);

    // review missed questions so the student can learn from them
    if (S.history && S.history.length) {
      var rev = el("div", "review-section");
      rev.appendChild(el("div", "section-title", "\u{1F4DA} Review Misses (" + S.history.length + ")"));
      S.history.forEach(function (entry) {
        rev.appendChild(reviewCard(entry));
      });
      card.appendChild(rev);
    }

    // newly crossed reward tiers
    var unlockedTiers = [];
    (st.tiers || []).forEach(function (t) {
      if (st.xp >= t.xp) unlockedTiers.push(t);
    });
    if (unlockedTiers.length) {
      var unlocks = el("div", "results-unlocks");
      unlocks.appendChild(el("div", "section-title", "\u{1F3C6} Rewards unlocked!"));
      unlockedTiers.forEach(function (t) {
        unlocks.appendChild(el("div", "unlock-item", "\u{1F381} " + t.label + " (" + t.xp + " XP)"));
      });
      card.appendChild(unlocks);
    }

    var again = el("button", "primary-btn", "Play Again \u{1F501}");
    again.addEventListener("click", function () { startRound(S.mode); });
    card.appendChild(again);
    var home = el("button", "ghost-btn", "\u{1F3E0} Home");
    home.addEventListener("click", showMenu);
    card.appendChild(home);
    s.appendChild(card);

    var newLevel = SQGame.getLevel().level;
    if (newLevel > SQStore.levelInfo(S.xp0).level) showLevelUp(newLevel);
    SQGame.updateHUD();
  }

  function showLevelUp(level) {
    var info = SQStore.levelInfo(level);
    var ov = el("div", "overlay");
    var card = el("div", "overlay-card");
    card.appendChild(el("div", "big", "\u{1F31F}"));
    card.appendChild(el("h2", null, "LEVEL " + level + "!"));
    card.appendChild(el("p", null, "Rank: <b>" + info.title + "</b>"));
    var btn = el("button", "primary-btn", "SWEET! \u{1F60E}");
    btn.addEventListener("click", function () { ov.remove(); });
    card.appendChild(btn);
    ov.appendChild(card);
    document.body.appendChild(ov);
    setTimeout(function () { if (ov.parentNode) ov.remove(); }, 5000);
  }

  // ---------- vault ----------
  function showVault() {
    freshScreen();
    SQGame.stopTimer();
    var st = SQGame.getState();
    var s = screen();
    var panel = el("div", "panel");
    var head = el("div", "panel-head");
    head.appendChild(el("h2", null, "\u{1F3C6} Reward Vault"));
    panel.appendChild(head);
    panel.appendChild(el("p", "panel-note", "Earn XP to unlock rewards. When one unlocks, show a grown-up to claim it!"));

    var list = el("div", "vault-list");
    panel.appendChild(list);

    function drawTiers() {
      list.innerHTML = "";
      st.tiers.forEach(function (t, i) {
        var row = el("div", "tier" + (st.xp >= t.xp ? " unlocked" : " locked"));
        var labelIn = el("input");
        labelIn.type = "text";
        labelIn.value = t.label;
        labelIn.addEventListener("input", function () { t.label = labelIn.value; saveTiers(); drawStatus(); });
        row.appendChild(labelIn);
        var xpIn = el("input", "xp-req");
        xpIn.type = "number";
        xpIn.min = "0";
        xpIn.value = t.xp;
        xpIn.addEventListener("input", function () {
          t.xp = parseInt(xpIn.value, 10) || 0;
          saveTiers();
          drawStatus();
        });
        row.appendChild(xpIn);
        var del = el("button", "del-btn", "\u{1F5D1}\uFE0F");
        del.addEventListener("click", function () {
          st.tiers.splice(i, 1);
          saveTiers();
          drawTiers();
        });
        row.appendChild(del);
        var status = el("span", "status");
        row.appendChild(status);
        list.appendChild(row);
        row._status = status;
      });
      drawStatus();
    }

    function drawStatus() {
      var rows = list.querySelectorAll(".tier");
      for (var i = 0; i < rows.length; i++) {
        var t = st.tiers[i];
        if (!t) continue;
        var statusEl = rows[i].querySelector(".status");
        if (!statusEl) continue;
        if (st.xp >= t.xp) statusEl.textContent = "\u2705 UNLOCKED";
        else statusEl.textContent = "\u{1F512} " + (t.xp - st.xp) + " XP to go";
        rows[i].classList.toggle("locked", st.xp < t.xp);
        rows[i].classList.toggle("unlocked", st.xp >= t.xp);
      }
    }

    function saveTiers() {
      SQStore.save(st);
      SQGame.updateHUD();
    }

    drawTiers();

    var addBtn = el("button", "ghost-btn", "\uFF0B Add a reward");
    addBtn.style.marginTop = "12px";
    addBtn.addEventListener("click", function () {
      st.tiers.push({ xp: 100, label: "New reward" });
      saveTiers();
      drawTiers();
    });
    panel.appendChild(addBtn);
    s.appendChild(panel);

    var back = el("button", "ghost-btn", "\u2B05\uFE0F Back");
    back.addEventListener("click", showMenu);
    s.appendChild(back);
  }

  // ---------- profile ----------
  function showProfile() {
    freshScreen();
    var st = SQGame.getState();
    var s = screen();
    var panel = el("div", "panel");
    var head = el("div", "panel-head");
    head.appendChild(el("h2", null, "\u{1F47E} Profile"));
    panel.appendChild(head);

    var lv = SQGame.getLevel();
    panel.appendChild(el("p", "panel-note", "Level " + lv.level + " \u2014 " + lv.title + " \u2022 " + st.xp + " XP"));

    panel.appendChild(el("div", "section-title", "Avatar"));
    var avGrid = el("div", "avatar-grid");
    AVATARS.forEach(function (a) {
      var locked = st.xp < a.need;
      var opt = el("button", "avatar-opt" + (locked ? " locked" : "") + (st.avatar === a.e ? " selected" : ""), locked ? "\u{1F512}" : a.e);
      opt.addEventListener("click", function () {
        if (locked) { toast("\u{1F512} Reach " + a.need + " XP to unlock!", false); return; }
        SQGame.setAvatar(a.e);
        showProfile();
      });
      avGrid.appendChild(opt);
    });
    panel.appendChild(avGrid);

    panel.appendChild(el("div", "section-title", "Stats"));
    var acc = st.totalAnswered ? Math.round((st.totalCorrect / st.totalAnswered) * 100) : 0;
    var statsGrid = el("div", "results-stats");
    [["\u2B50 XP", st.xp], ["\u{1F3AF} Correct", st.totalCorrect], ["\u{1F4AA} Accuracy", acc + "%"], ["\u{1F525} Best Streak", st.bestStreak], ["\u{1F4C5} Day Streak", st.days ? st.days.count : 0]].forEach(function (pair) {
      var r = el("div", "rstat");
      r.appendChild(el("span", null, pair[1]));
      r.appendChild(el("label", null, pair[0]));
      statsGrid.appendChild(r);
    });
    panel.appendChild(statsGrid);

    panel.appendChild(el("div", "section-title", "Badges"));
    var badgeGrid = el("div", "badge-grid");
    Object.keys(BADGE_META).forEach(function (id) {
      var meta = BADGE_META[id];
      var owned = st.badges && st.badges.indexOf(id) >= 0;
      var b = el("div", "badge" + (owned ? "" : " locked"));
      b.appendChild(el("div", "b-emoji", meta[0]));
      b.appendChild(el("div", "b-name", meta[1]));
      badgeGrid.appendChild(b);
    });
    panel.appendChild(badgeGrid);
    s.appendChild(panel);

    var back = el("button", "ghost-btn", "\u2B05\uFE0F Back");
    back.addEventListener("click", showMenu);
    s.appendChild(back);
  }

  // ---------- boot ----------
  function boot() {
    SQGame.init();
    document.getElementById("btn-home").addEventListener("click", showMenu);
    showSplash();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
