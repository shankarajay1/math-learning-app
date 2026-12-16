"use strict";
var SQStore = (function () {
  var KEY = "slopequest.v1";
  var DEFAULT = {
    xp: 0, streak: 0, bestStreak: 0,
    totalCorrect: 0, totalAnswered: 0, fastestMs: 0,
    days: { last: "", count: 0 },
    badges: [], avatar: "\u{1F680}", theme: "default",
    tiers: [
      { xp: 200, label: "30 min extra screen time" },
      { xp: 500, label: "Pick movie night" },
      { xp: 1000, label: "Ice cream run" }
    ],
    claimed: []
  };
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function load() {
    var raw = null;
    try { raw = localStorage.getItem(KEY); } catch (e) {}
    var s = raw ? JSON.parse(raw) : {};
    for (var k in DEFAULT) {
      if (!Object.prototype.hasOwnProperty.call(s, k)) s[k] = clone(DEFAULT[k]);
    }
    if (!Array.isArray(s.badges)) s.badges = [];
    if (!Array.isArray(s.tiers)) s.tiers = clone(DEFAULT.tiers);
    if (!Array.isArray(s.claimed)) s.claimed = [];
    if (!s.days || typeof s.days !== "object") s.days = { last: "", count: 0 };
    return s;
  }
  function save(s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    return s;
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  // Update the daily streak. Call once per session load.
  function touchDay(s) {
    var t = todayStr();
    if (s.days.last === t) return s;
    var y = new Date(); y.setDate(y.getDate() - 1);
    var yest = y.getFullYear() + "-" + (y.getMonth() + 1) + "-" + y.getDate();
    if (s.days.last === yest) s.days.count += 1;
    else s.days.count = 1;
    s.days.last = t;
    return s;
  }
  function levelInfo(xp) {
    var levels = [
      { n: 1, title: "Slope Rookie", xp: 0 },
      { n: 2, title: "Line Cadet", xp: 50 },
      { n: 3, title: "Grid Explorer", xp: 120 },
      { n: 4, title: "Rise Runner", xp: 210 },
      { n: 5, title: "Slope Scout", xp: 320 },
      { n: 6, title: "Line Lord", xp: 450 },
      { n: 7, title: "Intercept Hunter", xp: 600 },
      { n: 8, title: "Rise Over Run", xp: 780 },
      { n: 9, title: "Slope Sage", xp: 1000 },
      { n: 10, title: "Slope Legend", xp: 1250 }
    ];
    var idx = 0;
    for (var i = 0; i < levels.length; i++) {
      if (xp >= levels[i].xp) idx = i;
    }
    var cur = levels[idx];
    var next = levels[idx + 1] || null;
    var span = next ? (next.xp - cur.xp) : 1;
    var into = xp - cur.xp;
    var pct = next ? Math.round((into / span) * 100) : 100;
    return {
      level: cur.n, title: cur.title, xp: xp,
      next: next ? next.xp : null, pct: pct,
      into: into, span: span
    };
  }
  return {
    load: load, save: save, todayStr: todayStr,
    touchDay: touchDay, levelInfo: levelInfo, DEFAULT: DEFAULT
  };
})();
