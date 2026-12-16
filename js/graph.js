"use strict";
var SQGraph = (function () {
  var canvas, ctx, W, H, ox, oy, scale;
  var points = [];
  var target = null, showTargetPts = false;
  var systemLines = null, drawMode = "single", readonly = false;
  var onPoint = null, dragging = -1;

  var COL_A = "#4f8cff", COL_B = "#3ddc84";
  var GRAB_R = 0.8;          // grab radius in grid units (bigger = easier to re-grab a point)
  var activeId = null;        // pointerId of the active touch/mouse

  function evalT(x) { return (target.mNum / target.mDen) * x + target.b; }

  function graphPos(e) {
    var rect = canvas.getBoundingClientRect();
    var px = (e.clientX - rect.left) * (canvas.width / rect.width);
    var py = (e.clientY - rect.top) * (canvas.height / rect.height);
    return [Math.round(((px - ox) / scale) * 2) / 2, Math.round(((oy - py) / scale) * 2) / 2];
  }

  function maxPoints() { return drawMode === "dual" ? 4 : 2; }

  function onDown(e) {
    if (readonly) { if (e.preventDefault) e.preventDefault(); return; }
    if (activeId !== null && e.pointerId !== activeId) return;
    activeId = e.pointerId;
    var pos = graphPos(e);
    var idx = -1;
    for (var i = 0; i < points.length; i++) {
      if (Math.abs(points[i][0] - pos[0]) < GRAB_R && Math.abs(points[i][1] - pos[1]) < GRAB_R) { idx = i; break; }
    }
    if (idx < 0) {
      if (points.length >= maxPoints()) points = [];
      points.push(pos);
      idx = points.length - 1;
    }
    dragging = idx;
    draw();
    notify();
    if (e.preventDefault) e.preventDefault();
  }

  function onMove(e) {
    if (dragging < 0 || points.length === 0) return;
    if (activeId !== null && e.pointerId !== activeId) return;
    points[dragging] = graphPos(e);
    draw();
    notify();
  }

  function onUp(e) {
    if (activeId !== null && e && e.pointerId !== undefined && e.pointerId !== activeId) return;
    dragging = -1;
    activeId = null;
    notify();
  }

  function notify() { if (onPoint) onPoint(points.length); }

  function dot(x, y, fill, ring) {
    var px = ox + x * scale, py = oy - y * scale;
    if (ring) {
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, 2 * Math.PI);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, 2 * Math.PI);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function label(text, x, y, color) {
    ctx.fillStyle = color;
    ctx.font = "bold 12px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(text, ox + x * scale + 10, oy - y * scale - 8);
  }

  function userLine(p1, p2, color, letter) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox + p1[0] * scale, oy - p1[1] * scale);
    ctx.lineTo(ox + p2[0] * scale, oy - p2[1] * scale);
    ctx.stroke();
    if (letter) label(letter, p2[0], p2[1], color);
  }

  function sysLine(ln, color, letter) {
    var m = ln.mNum / ln.mDen;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox + -8.5 * scale, oy - (m * -8.5 + ln.b) * scale);
    ctx.lineTo(ox + 8.5 * scale, oy - (m * 8.5 + ln.b) * scale);
    ctx.stroke();
    if (letter) label(letter, 0.4, ln.b, color);
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);

    ctx.strokeStyle = "#1a1f3d";
    ctx.lineWidth = 1;
    for (var i = -8; i <= 8; i++) {
      var px = ox + i * scale;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, H); ctx.stroke();
      var py = oy - i * scale;
      ctx.beginPath(); ctx.moveTo(0, py); ctx.lineTo(W, py); ctx.stroke();
    }

    ctx.strokeStyle = "#39406e";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, oy); ctx.lineTo(W, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, 0); ctx.lineTo(ox, H); ctx.stroke();

    ctx.fillStyle = "#9aa3c7";
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    for (var j = -8; j <= 8; j += 2) {
      if (j === 0) continue;
      ctx.fillText(String(j), ox + j * scale, oy + 14);
      ctx.fillText(String(j), ox - 14, oy - j * scale + 4);
    }
    ctx.fillStyle = "#eef1ff";
    ctx.font = "bold 13px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("y", ox + 8, 14);
    ctx.fillText("x", W - 16, oy - 8);

    if (target) {
      ctx.strokeStyle = "#ffc94d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox + -8.5 * scale, oy - evalT(-8.5) * scale);
      ctx.lineTo(ox + 8.5 * scale, oy - evalT(8.5) * scale);
      ctx.stroke();
      if (showTargetPts) {
        var p1 = [0, target.b];
        var p2 = [target.mDen, target.mNum + target.b];
        dot(p1[0], p1[1], "#ffc94d", true);
        dot(p2[0], p2[1], "#ffc94d", true);
        label("(" + p1[0] + ", " + p1[1] + ")", p1[0], p1[1], "#ffc94d");
        label("(" + p2[0] + ", " + p2[1] + ")", p2[0], p2[1], "#ffc94d");
      }
    }

    if (systemLines) {
      sysLine(systemLines[0], COL_A, "A");
      sysLine(systemLines[1], COL_B, "B");
    }

    // Dashed guides from the point being dragged down to both axes, so the
    // student can see exactly which x and y values they are choosing.
    if (dragging >= 0 && points[dragging]) {
      var gd = points[dragging];
      var gx = ox + gd[0] * scale, gy = oy - gd[1] * scale;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, oy); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(ox, gy); ctx.stroke();
      ctx.setLineDash([]);
    }

    var dual = drawMode === "dual";
    for (var k = 0; k < points.length; k++) {
      dot(points[k][0], points[k][1], (dual && k >= 2) ? COL_B : COL_A, false);
    }
    if (dual) {
      if (points.length >= 2) userLine(points[0], points[1], COL_A, "A");
      if (points.length >= 4) userLine(points[2], points[3], COL_B, "B");
    } else if (points.length === 2) {
      userLine(points[0], points[1], COL_A, null);
      var rise = points[1][1] - points[0][1];
      var run = points[1][0] - points[0][0];
      if (run !== 0) {
        label("slope? " + rise + " up / " + run + " over", 0.5, -7.5, COL_A);
      }
    }
  }

  function init(c) {
    canvas = c;
    ctx = canvas.getContext("2d");
    W = canvas.width;
    H = canvas.height;
    scale = W / 16;
    ox = W / 2;
    oy = H / 2;
    points = [];
    target = null;
    showTargetPts = false;
    systemLines = null;
    drawMode = "single";
    readonly = false;
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
  }

  function setTarget(ln, showPts) {
    target = ln || null;
    showTargetPts = !!showPts;
    draw();
  }

  function getPoints() { return points; }
  function getTarget() { return target; }
  function setOnPoint(fn) { onPoint = fn; }
  function clearPoints() { points = []; draw(); }
  function redraw() { draw(); }

  // Programmatic point editing, used by the on-screen coordinate steppers so
  // students on a touch screen can place points precisely without dragging.
  function setPoint(index, x, y) {
    var max = drawMode === "dual" ? 4 : 2;
    if (index < 0 || index >= max) return;
    while (points.length <= index) points.push([0, 0]);
    points[index] = [x, y];
    draw();
    notify();
  }

  function setSystemLines(a, b) {
    systemLines = (a && b) ? [a, b] : null;
    draw();
  }
  function setDrawMode(mode) {
    drawMode = mode === "dual" ? "dual" : "single";
    draw();
  }
  function setReadonly(r) {
    readonly = !!r;
  }

  return {
    init: init, draw: redraw, setTarget: setTarget,
    getPoints: getPoints, getTarget: getTarget, setOnPoint: setOnPoint, clear: clearPoints,
    setPoint: setPoint,
    setSystemLines: setSystemLines, setDrawMode: setDrawMode, setReadonly: setReadonly
  };
})();
