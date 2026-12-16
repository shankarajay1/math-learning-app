"use strict";
var SQQuestions = (function () {
  function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { var t = b; b = a % b; a = t; } return a || 1; }
  function randInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
  function choice(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  var BASIC = [-3, -2, -1, 1, 2, 3];
  var FRACS = [[1, 2], [-1, 2], [2, 3], [-2, 3], [3, 2], [-3, 2], [1, 3], [2, 1]];
  function genLine(level) {
    var mNum, mDen;
    var useFrac = level >= 4 && Math.random() < 0.55;
    if (useFrac) { var f = choice(FRACS); mNum = f[0]; mDen = f[1]; }
    else { mNum = choice(BASIC); mDen = 1; }
    if (level >= 7 && Math.random() < 0.3) { mNum = -mNum; }
    if (level >= 8) { var extra = choice([-1, 1]); mNum += extra; }
    var g = gcd(mNum, mDen);
    if (mNum !== 0) { mNum /= g; mDen /= g; }
    if (mDen < 0) { mNum = -mNum; mDen = -mDen; }
    if (mNum === 0) { mDen = 1; }
    var b = randInt(-5, 5);
    return { mNum: mNum, mDen: mDen, b: b };
  }
  function evalLine(ln, x) { return (ln.mNum / ln.mDen) * x + ln.b; }
  function pointsOn(ln) {
    var x1 = 0, y1 = ln.b;
    var x2 = ln.mDen, y2 = ln.mNum + ln.b;
    return [[x1, y1], [x2, y2]];
  }
  function fmtNum(n, d) {
    if (d === 1) return String(n);
    return n + "/" + d;
  }
  function equationText(ln) {
    var lhs;
    if (ln.mNum === 0) {
      return "y = " + (ln.b < 0 ? "\u2212" + Math.abs(ln.b) : ln.b);
    } else {
      var coef;
      if (ln.mDen === 1) coef = String(ln.mNum);
      else coef = ln.mNum + "/" + ln.mDen;
      if (ln.mNum === 1) coef = "";
      else if (ln.mNum === -1) coef = "-";
      else if (ln.mDen !== 1) coef = "(" + ln.mNum + "/" + ln.mDen + ")";
      lhs = "y = " + coef + "x";
    }
    if (ln.b === 0) return lhs;
    if (ln.b > 0) return lhs + " + " + ln.b;
    return lhs + " \u2212 " + Math.abs(ln.b);
  }
  function slopeText(ln) {
    if (ln.mNum === 0) return "0";
    return fmtNum(ln.mNum, ln.mDen);
  }
  function interceptText(ln) { return String(ln.b); }
  function parseNum(s) {
    s = String(s).trim().replace(/\u2212/g, "-").replace(/×/g, "*").replace(/÷/g, "/");
    if (s === "") return NaN;
    if (s.indexOf("/") >= 0) {
      var parts = s.split("/");
      var num = parseFloat(parts[0]), den = parseFloat(parts[1]);
      if (den === 0) return NaN;
      return num / den;
    }
    return parseFloat(s);
  }
  function allSlopes() {
    var list = [];
    for (var n = -4; n <= 4; n++) {
      if (n === 0) continue;
      list.push(String(n));
    }
    var fracs = [[1, 2], [-1, 2], [1, 3], [2, 3], [2, 3], [3, 2], [-3, 2], [-2, 3]];
    for (var i = 0; i < fracs.length; i++) {
      list.push(fmtNum(fracs[i][0], fracs[i][1]));
    }
    return list;
  }
  function buildOptions(correct, pool, size) {
    var opts = [correct];
    var seen = {};
    seen[correct] = true;
    var unique = [];
    pool.forEach(function (s) {
      if (s !== correct && !seen[s]) { seen[s] = true; unique.push(s); }
    });
    var candidates = shuffle(unique);
    for (var i = 0; i < candidates.length && opts.length < size; i++) {
      opts.push(candidates[i]);
    }
    var guard = 0;
    while (opts.length < size) {
      var v = (guard * 2 + 1) + "/" + (guard + 2);
      if (opts.indexOf(v) < 0) { opts.push(v); }
      guard++;
    }
    return shuffle(opts);
  }
  function mc2slopes(ln) {
    var correct = slopeText(ln);
    var pool = allSlopes().filter(function (s) { return s !== correct; });
    return { q: "What is the slope of this line?", options: buildOptions(correct, pool, 4), correct: correct };
  }
  function mc2intercept(ln) {
    var correct = interceptText(ln);
    var pool = [];
    for (var b = -6; b <= 6; b++) {
      if (b === ln.b) continue;
      pool.push(String(b));
    }
    return { q: "What is the y-intercept of this line?", options: buildOptions(correct, pool, 4), correct: correct };
  }
  function mc2equation(ln) {
    var correct = equationText(ln);
    var pool = allSlopes().map(function (s) {
      return "y = " + (s === "1" ? "" : s === "-1" ? "-" : s + "x") + " + " + (Math.floor(Math.random() * 7) - 3);
    });
    return { q: "Which equation matches this line?", options: buildOptions(correct, pool, 4), correct: correct };
  }
  function mcFromPoints(points) {
    var ln = { mNum: points[1][1] - points[0][1], mDen: points[1][0] - points[0][0], b: points[0][1] };
    var g = gcd(ln.mNum, ln.mDen);
    ln.mNum /= g; ln.mDen /= g;
    if (ln.mDen < 0) { ln.mNum = -ln.mNum; ln.mDen = -ln.mDen; }
    var correct = equationText(ln);
    var options = [correct];
    var seen = {};
    seen[correct] = true;
    var deltas = [
      [ln.mNum + 1, ln.mDen], [ln.mNum - 1, ln.mDen],
      [ln.mNum, ln.mDen + ln.mNum], [ln.mDen, ln.mNum]
    ];
    for (var i = 0; i < deltas.length && options.length < 4; i++) {
      var nn = ln.mNum + deltas[i][0], dd = ln.mDen;
      var txt = equationText({ mNum: nn, mDen: dd, b: ln.b });
      if (!seen[txt]) { options.push(txt); seen[txt] = true; }
    }
    var guard = 0;
    while (options.length < 4) {
      var v = "y = " + (guard * 2 + 3) + "x + " + (guard - 2);
      if (options.indexOf(v) < 0) { options.push(v); }
      guard++;
    }
    return { q: "Which equation describes the line through these two points?", options: shuffle(options), correct: correct };
  }
  function pointsToLine(points) {
    var ln = { mNum: points[1][1] - points[0][1], mDen: points[1][0] - points[0][0], b: points[0][1] };
    if (ln.mDen === 0) return null;
    var g = gcd(Math.abs(ln.mNum), Math.abs(ln.mDen));
    ln.mNum /= g; ln.mDen /= g;
    if (ln.mDen < 0) { ln.mNum = -ln.mNum; ln.mDen = -ln.mDen; }
    if (typeof ln.b !== "number" || isNaN(ln.b)) return null;
    return ln;
  }
  function lineMatches(ln, x, y) {
    return (ln.mNum / ln.mDen) * x + ln.b === y;
  }
  // ---------- systems of equations ----------
  function coordText(x, y) {
    function n(v) { return v < 0 ? "\u2212" + Math.abs(v) : String(v); }
    return "(" + n(x) + ", " + n(y) + ")";
  }
  function genSystem(level) {
    var pool = level < 4 ? [-2, -1, 1, 2] : [-3, -2, -1, 1, 2, 3];
    var maxC = level < 4 ? 3 : 4;
    var i1 = randInt(0, pool.length - 1);
    var i2 = randInt(0, pool.length - 2);
    if (i2 >= i1) i2++;
    var m1 = pool[i1], m2 = pool[i2];
    var x0 = randInt(-maxC, maxC), y0 = randInt(-maxC, maxC);
    var b1 = y0 - m1 * x0, b2 = y0 - m2 * x0;
    var tries = 0;
    while ((Math.abs(b1) > 7 || Math.abs(b2) > 7) && tries < 80) {
      x0 = randInt(-maxC, maxC); y0 = randInt(-maxC, maxC);
      b1 = y0 - m1 * x0; b2 = y0 - m2 * x0;
      tries++;
    }
    if (Math.abs(b1) > 7 || Math.abs(b2) > 7) { x0 = 0; y0 = randInt(-4, 4); b1 = y0; b2 = y0; }
    return {
      a: { mNum: m1, mDen: 1, b: b1 },
      b: { mNum: m2, mDen: 1, b: b2 },
      x0: x0, y0: y0
    };
  }
  function finishOptions(correct, dummies) {
    var opts = [correct];
    for (var i = 0; i < dummies.length && opts.length < 4; i++) {
      if (dummies[i] !== correct && opts.indexOf(dummies[i]) < 0) opts.push(dummies[i]);
    }
    var guard = 0;
    while (opts.length < 4) {
      var c = coordText(randInt(-5, 5), randInt(-5, 5));
      if (opts.indexOf(c) < 0) opts.push(c);
      guard++;
      if (guard > 80) opts.push(coordText(randInt(-9, 9), randInt(-9, 9)));
    }
    return { options: shuffle(opts), correct: correct };
  }
  function sysFindOptions(sys) {
    var correct = coordText(sys.x0, sys.y0);
    var dummies = [
      coordText(sys.y0, sys.x0),
      coordText(sys.x0 + 1, sys.y0),
      coordText(sys.x0, sys.y0 + 1),
      coordText(sys.x0 - 1, sys.y0 - 1)
    ];
    return finishOptions(correct, dummies);
  }
  function sysPointOptions(sys) {
    var m1 = sys.a.mNum / sys.a.mDen, b1 = sys.a.b;
    var m2 = sys.b.mNum / sys.b.mDen, b2 = sys.b.b;
    var correct = coordText(sys.x0, sys.y0);
    var dummies = [
      coordText(sys.x0 + 1, m1 * (sys.x0 + 1) + b1),
      coordText(sys.x0 - 1, m2 * (sys.x0 - 1) + b2),
      coordText(sys.x0 + 2, m1 * (sys.x0 + 2) + b1)
    ];
    return finishOptions(correct, dummies);
  }
  return {
    genLine: genLine, evalLine: evalLine, pointsOn: pointsOn,
    equationText: equationText, slopeText: slopeText, interceptText: interceptText,
    parseNum: parseNum, pointsToLine: pointsToLine, lineMatches: lineMatches,
    mc2slopes: mc2slopes, mc2intercept: mc2intercept, mc2equation: mc2equation,
    mcFromPoints: mcFromPoints,
    genSystem: genSystem, coordText: coordText,
    sysFindOptions: sysFindOptions, sysPointOptions: sysPointOptions
  };
})();
