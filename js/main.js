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

  // ---------- question builders ----------
  function buildQuestions(mode) {
    var lv = SQGame.getLevel().level;
    var qs = [];
    var i;
    if (mode === "graph") {
      for (i = 0; i < 5; i++) qs.push({ type: "draw", line: SQQuestions.genLine(lv) });
    } else if (mode === "code") {
      for (i = 0; i < 5; i++) qs.push({ type: "decode", line: SQQuestions.genLine(lv) });
    } else if (mode === "fire") {
      var kinds = ["slope", "intercept", "equation"];
      for (i = 0; i < 8; i++) {
        var ln = SQQuestions.genLine(lv);
        var kind = kinds[i % 3];
        if (kind === "slope") {
          var mc = SQQuestions.mc2slopes(ln);
          qs.push({ type: "mc", title: "What is the slope of this line?", eq: SQQuestions.equationText(ln), options: mc.options, correct: mc.correct });
        } else if (kind === "intercept") {
          var mi = SQQuestions.mc2intercept(ln);
          qs.push({ type: "mc", title: "What is the y-intercept of this line?", eq: SQQuestions.equationText(ln), options: mi.options, correct: mi.correct });
        } else {
          var b = Math.floor(Math.random() * 7) - 3;
          var m = (Math.floor(Math.random() * 5) - 2) || 1;
          var targetLn = { mNum: m, mDen: 1, b: b };
          var tEq = SQQuestions.equationText(targetLn);
          var opts = [tEq];
          var dummies = [
            { mNum: m, mDen: 1, b: b + 2 },
            { mNum: -m, mDen: 1, b: b },
            { mNum: m, mDen: 2, b: b }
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
          qs.push({ type: "mc", title: "Which equation matches this description?", eq: "slope " + SQQuestions.slopeText(targetLn) + ", y-int " + SQQuestions.interceptText(targetLn), options: opts, correct: tEq });
        }
      }
    } else if (mode === "system") {
      var kinds = ["sysgraph", "sysfind", "syspoint"];
      for (i = 0; i < 6; i++) {
        var sys = SQQuestions.genSystem(lv);
        var kind = kinds[i % 3];
        if (kind === "sysgraph") {
          qs.push({ type: "sysgraph", lineA: sys.a, lineB: sys.b, x0: sys.x0, y0: sys.y0 });
        } else if (kind === "sysfind") {
          var fo = SQQuestions.sysFindOptions(sys);
          qs.push({ type: "sysfind", title: "Where do lines A & B cross?", lineA: sys.a, lineB: sys.b, options: fo.options, correct: fo.correct });
        } else {
          var po = SQQuestions.sysPointOptions(sys);
          qs.push({ type: "syspoint", title: "Which point is the solution to this system?", lineA: sys.a, lineB: sys.b, options: po.options, correct: po.correct });
        }
      }
    } else if (mode === "boss") {
      var pool2 = ["graph", "code", "system", "fire"];
      for (i = 0; i < 5; i++) {
        var k = pool2[i % pool2.length];
        var sub = buildQuestions(k);
        qs.push(sub[0]);
      }
    }
    return qs;
  }

  // ---------- round / play ----------
  function startRound(mode) {
    SQGame.stopTimer();
    var qs = buildQuestions(mode);
    S = {
      mode: mode, qs: qs, idx: 0, correct: 0,
      xp0: SQGame.getState().xp,
      newBadges: [], tierUnlocked: []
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
    s.appendChild(top);

    var stage = el("div", "q-stage");
    s.appendChild(stage);

    fill.style.width = Math.round((S.idx / S.qs.length) * 100) + "%";
    renderQuestion(stage);
  }

  function sysLegend(lineA, lineB) {
    var leg = el("div", "sys-legend");
    leg.appendChild(el("span", "eq-a", "A: " + SQQuestions.equationText(lineA)));
    leg.appendChild(el("span", "eq-b", "B: " + SQQuestions.equationText(lineB)));
    return leg;
  }

  function renderQuestion(stage) {
    stage.innerHTML = "";
    var q = S.qs[S.idx];
    S.qStart = Date.now();

    var prompt = el("div", "question-prompt");
    var area = el("div", "answer-area");
    var feedback = el("div", "feedback hidden");

    if (q.type === "draw") {
      prompt.appendChild(el("div", null, "Draw this line on the grid:"));
      prompt.appendChild(el("div", "eq", SQQuestions.equationText(q.line)));
      prompt.appendChild(el("div", "hint", "Tap two points on the grid. Tap a point again to drag it."));
      var wrap = el("div", "canvas-wrap");
      var cv = el("canvas");
      cv.width = 480; cv.height = 480;
      wrap.appendChild(cv);
      area.appendChild(wrap);
      var btnRow = el("div", "input-row");
      var clearBtn = el("button", "ghost-btn", "\u{1F9F} Clear");
      clearBtn.style.flex = "0 0 auto";
      clearBtn.addEventListener("click", function () { SQGraph.clear(); });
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
      area.appendChild(goBtn);
      stage.appendChild(prompt);
      stage.appendChild(area);
      stage.appendChild(feedback);
      SQGraph.init(cv2);
      SQGraph.setTarget(q.line, true);
    } else if (q.type === "sysgraph") {
      prompt.appendChild(el("div", null, "Graph this system:"));
      prompt.appendChild(sysLegend(q.lineA, q.lineB));
      prompt.appendChild(el("div", "hint", "Tap 2 points for line A (blue), then 2 points for line B (green)."));
      var wrapS = el("div", "canvas-wrap");
      var cvS = el("canvas");
      cvS.width = 480; cvS.height = 480;
      wrapS.appendChild(cvS);
      area.appendChild(wrapS);
      var btnRowS = el("div", "input-row");
      var clearBtnS = el("button", "ghost-btn", "\u{1F9F} Clear");
      clearBtnS.style.flex = "0 0 auto";
      clearBtnS.addEventListener("click", function () { SQGraph.clear(); });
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
        feedback.innerHTML = "\u23F1 Time's up! It was <b>" + (q.correct || "") + "</b>";
        submitAnswer(false, 99999);
      });
    }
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
    submitAnswer(correct, Date.now() - S.qStart);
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
    submitAnswer(correct, Date.now() - S.qStart);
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
    submitAnswer(correct, Date.now() - S.qStart);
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
    submitAnswer(correct, Date.now() - S.qStart);
  }

  function submitAnswer(correct, ms) {
    SQGame.stopTimer();
    var prevLevel = SQGame.getLevel().level;
    SQGame.recordAnswer(correct, ms);
    SQGame.updateHUD();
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

  // ---------- results ----------
  function showResults() {
    SQGame.stopTimer();
    var st = SQGame.getState();
    var total = S.qs.length;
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
    showMenu();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
