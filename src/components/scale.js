/*
 * The instrument. Beam angle is linear in evidence points (log odds); the
 * dial needle is linear in the probability shown beside it; block size is evidence strength. Everything it draws comes
 * from core.js results.
 */
(function (global) {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";

  var GEOMETRY = {
    wide: { W: 1200, H: 500, px: 600, py: 205, arm: 370, drop: 190, pan: 320, arc: 150, block: 1, base: 492 },
    narrow: { W: 390, H: 318, px: 195, py: 112, arm: 116, drop: 150, pan: 154, arc: 82, block: 0.66, base: 312 },
  };
  var SIZE = { supporting: [58, 32], moderate: [70, 40], strong: [86, 50], veryStrong: [116, 66] };
  var TILT_PER_POINT = 0.85; // degrees
  var SWEEP = 144; // degrees of dial from 0% to 100%
  function dial(p) { return (p - 0.5) * SWEEP; }
  var LIMIT = 16;

  function el(name, attrs, parent) {
    var node = document.createElementNS(NS, name);
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(node);
    return node;
  }
  function clamp(v) { return Math.max(-LIMIT, Math.min(LIMIT, v)); }
  function polar(cx, cy, r, deg) {
    var a = (deg * Math.PI) / 180;
    return [cx + r * Math.sin(a), cy - r * Math.cos(a)];
  }
  function sector(cx, cy, r0, r1, a0, a1) {
    var p = polar(cx, cy, r1, a0), q = polar(cx, cy, r1, a1), s = polar(cx, cy, r0, a1), t = polar(cx, cy, r0, a0);
    return "M" + p + "A" + r1 + " " + r1 + " 0 0 1 " + q + "L" + s + "A" + r0 + " " + r0 + " 0 0 0 " + t + "Z";
  }

  function createScale(svg, onRemove) {
    var g, beam, pointer, pans, mode;
    var shown = 0, velocity = 0, target = 0, frame = null, last = null;
    var items = [];
    var still = window.matchMedia("(prefers-reduced-motion: reduce)");

    function build(nextMode) {
      mode = nextMode;
      g = GEOMETRY[mode];
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      svg.setAttribute("viewBox", "0 0 " + g.W + " " + g.H);
      svg.setAttribute("class", mode);

      // Gauge: three flat zones. Boundaries sit between the integer points.
      var zones = el("g", { class: "zones" }, svg);
      var edge = [0, 0.1, 0.9, 1];
      ["zone-benign", "zone-vus", "zone-path"].forEach(function (cls, i) {
        el("path", { class: cls, d: sector(g.px, g.py, g.arc * 0.72, g.arc, dial(edge[i]), dial(edge[i + 1])) }, zones);
      });
      var out = g.arc + (mode === "wide" ? 16 : 10);
      // Direction words ride on the threshold labels, clear of the tilting beam.
      [[0.1, "harmless 10%", "end"], [0.5, "50%", "middle"], [0.9, "90% harmful", "start"]].forEach(function (mark) {
        var p = polar(g.px, g.py, out, dial(mark[0]));
        el("text", { class: "tick", x: p[0], y: p[1], "text-anchor": mark[2] }, zones).textContent = mark[1];
      });

      el("path", { class: "post", d: "M" + g.px + " " + g.py + "V" + g.base }, svg);
      el("path", { class: "foot", d: "M" + (g.px - g.arm * 0.34) + " " + g.base + "h" + g.arm * 0.68 }, svg);

      pans = [el("g", { class: "pan benign" }, svg), el("g", { class: "pan pathogenic" }, svg)];
      beam = el("g", {}, svg);
      el("path", { class: "beam", d: "M" + (g.px - g.arm) + " " + g.py + "h" + g.arm * 2 }, beam);
      [-1, 1].forEach(function (s) {
        el("circle", { class: "hook", cx: g.px + s * g.arm, cy: g.py, r: mode === "wide" ? 9 : 4.5 }, beam);
      });
      pointer = el("path", { class: "pointer", d: "M" + g.px + " " + g.py + "V" + (g.py - g.arc * 0.94) }, svg);
      el("circle", { class: "pivot", cx: g.px, cy: g.py, r: mode === "wide" ? 16 : 8 }, svg);
      fill();
      place();
    }

    // Shelf-pack the blocks, heaviest at the bottom.
    function pack(list) {
      var room = g.pan - 12 * g.block, gap = 6 * g.block, rows = [], row = null;
      list.slice().sort(function (a, b) { return Math.abs(b.points) - Math.abs(a.points); }).forEach(function (item) {
        var w = SIZE[item.strength][0] * g.block, h = SIZE[item.strength][1] * g.block;
        if (!row || row.w + gap + w > room) {
          row = { w: -gap, h: h, items: [] };
          rows.push(row);
        }
        row.items.push({ item: item, w: w, h: h });
        row.w += gap + w;
      });
      return { rows: rows, gap: gap };
    }

    function fill() {
      pans.forEach(function (pan, index) {
        var direction = index === 0 ? -1 : 1;
        var before = {};
        Array.prototype.forEach.call(pan.querySelectorAll(".weight"), function (n) { before[n.dataset.code] = true; });
        while (pan.firstChild) pan.removeChild(pan.firstChild);
        var half = g.pan / 2;
        el("path", { class: "string", d: "M" + -half + " " + g.drop + "L0 0L" + half + " " + g.drop }, pan);
        el("path", { class: "dish", d: "M" + -half + " " + g.drop + "h" + g.pan }, pan);
        el("text", { class: "pan-name", x: 0, y: g.drop + (mode === "wide" ? 30 : 17), "text-anchor": "middle" }, pan)
          .textContent = direction < 0 ? "harmless side" : "harmful side";

        var packed = pack(items.filter(function (i) { return Math.sign(i.points) === direction; }));
        var y = g.drop - 5 * g.block;
        packed.rows.forEach(function (row) {
          var x = -row.w / 2;
          y -= row.h;
          row.items.forEach(function (b) {
            var code = b.item.code;
            var block = el("g", { class: "weight" + (before[code] ? "" : " drop"), "data-code": code }, pan);
            el("title", {}, block).textContent = "Take " + code + " off the scale";
            el("rect", { x: x, y: y, width: b.w, height: b.h, rx: 2 }, block);
            el("text", { x: x + b.w / 2, y: y + b.h / 2, "text-anchor": "middle", "dominant-baseline": "central" }, block).textContent = code;
            block.addEventListener("click", function () { onRemove(code); });
            x += b.w + packed.gap;
          });
          y -= packed.gap;
        });
      });
    }

    function place() {
      var tilt = clamp(shown) * TILT_PER_POINT, a = (tilt * Math.PI) / 180;
      beam.setAttribute("transform", "rotate(" + tilt + " " + g.px + " " + g.py + ")");
      pointer.setAttribute("transform", "rotate(" + dial(global.VUSTriage.posteriorFromPoints(shown)) + " " + g.px + " " + g.py + ")");
      pans.forEach(function (pan, index) {
        var s = index === 0 ? -1 : 1;
        pan.setAttribute("transform", "translate(" + (g.px + s * g.arm * Math.cos(a)) + " " + (g.py + s * g.arm * Math.sin(a)) + ")");
      });
    }

    // A lightly damped balance: it overshoots, then settles.
    function step(now) {
      var dt = Math.min(0.032, last === null ? 0.016 : (now - last) / 1000);
      last = now;
      velocity += ((target - shown) * 110 - velocity * 11) * dt;
      shown += velocity * dt;
      if (Math.abs(target - shown) < 0.01 && Math.abs(velocity) < 0.05) {
        shown = target;
        velocity = 0;
        frame = null;
        place();
        return;
      }
      place();
      frame = requestAnimationFrame(step);
    }

    function set(nextItems, points) {
      items = nextItems;
      target = points;
      fill();
      if (still.matches) {
        shown = target;
        place();
      } else if (frame === null) {
        last = null;
        frame = requestAnimationFrame(step);
      }
    }

    function resize(width) {
      var next = width < 640 ? "narrow" : "wide";
      if (next !== mode) build(next);
    }

    function destroy() {
      if (frame !== null) cancelAnimationFrame(frame);
      frame = null;
    }

    return { set: set, resize: resize, destroy: destroy };
  }

  global.VUSScale = createScale;
})(window);
