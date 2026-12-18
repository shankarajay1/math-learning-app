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

  // ========== MATH ENGINE INTEGRITY TESTS ==========
  // Verify critical math operations produce correct results
  function testMathEngine() {
    var errors = [];

    // Test genLine produces valid rational slopes
    for (var lvl = 1; lvl <= 10; lvl++) {
      for (var i = 0; i < 20; i++) {
        var ln = genLine(lvl);
        if (typeof ln.mNum !== "number" || typeof ln.mDen !== "number" || typeof ln.b !== "number") {
          errors.push("genLine(" + lvl + "): invalid return type");
        }
        if (ln.mDen === 0) {
          errors.push("genLine(" + lvl + "): mDen=0");
        }
        if (Math.abs(ln.b) > 5) {
          errors.push("genLine(" + lvl + "): b out of range");
        }
      }
    }

    // Test evalLine accuracy
    var testLine = { mNum: 1, mDen: 2, b: 3 };
    if (evalLine(testLine, 0) !== 3) errors.push("evalLine: x=0 failed");
    if (evalLine(testLine, 2) !== 4) errors.push("evalLine: slope calculation failed");

    // Test pointsOn generates points on the line
    var pts = pointsOn(testLine);
    if (pts.length !== 2) errors.push("pointsOn: should return 2 points");
    var p0 = pts[0], p1 = pts[1];
    if (evalLine(testLine, p0[0]) !== p0[1]) errors.push("pointsOn: first point not on line");
    if (evalLine(testLine, p1[0]) !== p1[1]) errors.push("pointsOn: second point not on line");

    // Test parseNum handles fraction input
    var parsed = parseNum("3/4");
    if (Math.abs(parsed - 0.75) > 1e-6) errors.push("parseNum: fraction parsing failed");
    parsed = parseNum("-5/2");
    if (Math.abs(parsed + 2.5) > 1e-6) errors.push("parseNum: negative fraction failed");

    // Test equationText renders multiple forms
    function eq1(ln) { return equationText(ln); }
    var ln1 = { mNum: 1, mDen: 1, b: 0 };
    var ln2 = { mNum: 0, mDen: 1, b: 5 };
    var ln3 = { mNum: 2, mDen: 3, b: -2 };
    if (eq1(ln1) !== "y = x") errors.push("equationText: simple line failed");
    if (equationText(ln2) !== "y = 5") errors.push("equationText: horizontal line failed");
    if (equationText(ln3).indexOf("(2/3)x") < 0) errors.push("equationText: fractional line failed");

    // Since this is a node.js environment; we're just reporting errors
    if (errors.length > 0) {
      throw new Error("Math engine validation failed:\n" + errors.join("\n"));
    }
    return true;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      genLine, evalLine, pointsOn, equationText, slopeText, interceptText,
      parseNum, pointsToLine, lineMatches, allSlopes, buildOptions,
      mc2slopes, mc2intercept, mc2equation, mcFromPoints,
      genSystem, coordText, sysFindOptions, sysPointOptions,
      testMathEngine
    };
    // Run validation on module load
    testMathEngine();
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
      if (ln.mDen === 1) {
        if (ln.mNum === 1) coef = "";
        else if (ln.mNum === -1) coef = "-";
        else coef = String(ln.mNum);
      } else {
        coef = "(" + ln.mNum + "/" + ln.mDen + ")";
      }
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
    var fracs = [[1, 2], [-1, 2], [1, 3], [2, 3], [-2, 3], [3, 2], [-3, 2]];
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
  // ========== MATH ENGINE INTEGRITY CHECKS ==========
  // Comprehensive validation to catch calculation errors at startup
  (function validateMathEngine() {
    var errors = [];

    // Test genLine produces valid lines across all levels
    for (var lvl = 1; lvl <= 10; lvl++) {
      for (var i = 0; i < 50; i++) {
        var ln = genLine(lvl);
        if (typeof ln.mNum !== "number" || typeof ln.mDen !== "number" || typeof ln.b !== "number") {
          errors.push("genLine(" + lvl + "): invalid type");
        }
        if (ln.mDen === 0) {
          errors.push("genLine(" + lvl + "): mDen=0");
        }
        if (Math.abs(ln.b) > 5) {
          errors.push("genLine(" + lvl + "): b outside [-5,5]");
        }
      }
    }

    // Test pointsOn produces points on the line
    var testLn = { mNum: 2, mDen: 3, b: -2 };
    var pts = pointsOn(testLn);
    if (pts.length !== 2) errors.push("pointsOn: wrong point count");
    var p0 = pts[0], p1 = pts[1];
    if (evalLine(testLn, p0[0]) !== p0[1]) errors.push("pointsOn: first point not on line");
    if (evalLine(testLn, p1[0]) !== p1[1]) errors.push("pointsOn: second point not on line");

    // Test parseNum handles all fraction formats
    var cases = [
      ["3/4", 0.75],
      ["-5/2", -2.5],
      ["0/5", 0],
      ["1/1", 1]
    ];
    for (i = 0; i < cases.length; i++) {
      var input = cases[i][0], expected = cases[i][1];
      var result = parseNum(input);
      if (Math.abs(result - expected) > 1e-6) {
        errors.push("parseNum('" + input + "') returned " + result + ", expected " + expected);
      }
    }

    // Test equationText renders correctly
    var ln1 = { mNum: 1, mDen: 1, b: 0 };
    var ln2 = { mNum: 0, mDen: 1, b: 5 };
    var ln3 = { mNum: 2, mDen: 3, b: -2 };
    var ln4 = { mNum: -1, mDen: 2, b: 3 };

    if (equationText(ln1) !== "y = x") errors.push("equationText: simple line failed");
    if (equationText(ln2) !== "y = 5") errors.push("equationText: horizontal line failed");
    if (equationText(ln3).indexOf("(2/3)x") < 0) errors.push("equationText: fractional line failed");
    if (equationText(ln4).indexOf("-") < 0) errors.push("equationText: negative slope failed");

    // Test allSlopes returns unique values
    var slopes = allSlopes();
    if (slopes.length === 0) errors.push("allSlopes: empty");
    var seen = {};
    for (i = 0; i < slopes.length; i++) {
      var s = slopes[i];
      if (seen[s]) errors.push("allSlopes: duplicate '" + s + "'");
      seen[s] = true;
      var n = parseNum(s);
      if (n < -4 || n > 4) {
        errors.push("allSlopes: out of range '" + s + "'");
      }
    }

    // Test gcd reduces properly
    if (gcd(4, 6) !== 2) errors.push("gcd(4,6): should be 2");
    if (gcd(-4, 6) !== 2) errors.push("gcd(-4,6): should be 2");
    if (gcd(0, 5) !== 5) errors.push("gcd(0,5): should be 5");

    if (errors.length > 0) {
      throw new Error("Math engine validation failed:\n" + errors.join("\n"));
    }
  })();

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
