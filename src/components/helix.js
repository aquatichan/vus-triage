/*
 * The evidence helix, read top to bottom: every rung is one piece of evidence
 * (colour = direction, thickness = strength), then the gate, then the call.
 */
(function (global) {
  "use strict";
  var VUS = global.VUS, s = VUS.s, A = global.VUSAnalysis, core = global.VUSTriage;

  var W = 440, CX = 220, AMP = 158, TOP = 24, BOTTOM = 468, GATE = 494, H = 660;
  var THICK = { supporting: 22, moderate: 27, strong: 34, veryStrong: 46 };

  // options: { onRemove(code) }
  VUS.helix = function (options) {
    var svg = s("svg", { class: "helix", viewBox: "0 0 " + W + " " + H, role: "group" });

    function strand(sign, y0, step, from, to) {
      // Split into front and back halves so the twist reads without shading.
      var parts = { front: "", back: "" }, previous = null;
      for (var y = from; y <= to + 0.01; y += 4) {
        var theta = Math.PI * (y - y0) / step;
        var x = CX - sign * AMP * Math.cos(theta);
        var side = sign * Math.sin(theta) >= 0 ? "front" : "back";
        if (previous && previous.side !== side) parts[side] += "M" + previous.x + " " + previous.y + "L" + x.toFixed(1) + " " + y;
        else parts[side] += (previous ? "L" : "M") + x.toFixed(1) + " " + y;
        previous = { x: x.toFixed(1), y: y, side: side };
      }
      return parts;
    }

    return {
      element: svg,
      update: function (result) {
        var focused = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute("data-rung");
        VUS.clear(svg);
        var items = result.items, shut = result.status === "abstain" || result.status === "empty";
        var slots = Math.max(items.length, 4);
        var step = (BOTTOM - TOP) / slots;
        var y0 = TOP + step / 2 + (slots - items.length) * step / 2;
        var end = shut ? GATE : GATE + 60;
        var a = strand(1, y0, step, TOP, end), b = strand(-1, y0, step, TOP, end);
        svg.setAttribute("aria-label", "Clues about this gene change. " + (items.length
          ? items.map(function (i) { return i.code + " " + A.signed(i.points); }).join(", ") + ". "
          : "No evidence. ") + A.CALL[result.status] + ".");

        svg.appendChild(s("path", { class: "strand back", d: a.back + b.back }));
        items.forEach(function (item, i) {
          var y = y0 + i * step;
          var height = Math.min(THICK[item.strength], step * 0.78);
          var remove = function () { options.onRemove(item.code); };
          var rung = s("g", {
            class: "rung " + (item.points > 0 ? "pathogenic" : "benign"), role: "button", tabindex: "0", "data-rung": item.code,
            "aria-label": "Take " + item.code + " off. " + item.label,
            onclick: remove,
            onkeydown: function (event) {
              if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); remove(); }
            },
          },
            s("title", { text: "Take " + item.code + " off: " + item.label }),
            s("rect", { class: "hit", x: CX - AMP, y: y - Math.max(height, 26) / 2, width: AMP * 2, height: Math.max(height, 26) }),
            s("rect", { class: "bar", x: CX - AMP, y: y - height / 2, width: AMP * 2, height: height }),
            s("text", { x: CX, y: y, "text-anchor": "middle", "dominant-baseline": "central", text: VUS.SHORT[item.code] + "  " + A.signed(item.points) }));
          svg.appendChild(rung);
        });
        if (!items.length) {
          svg.appendChild(s("text", { class: "none", x: CX, y: (TOP + BOTTOM) / 2, "text-anchor": "middle", text: "no evidence" }));
        }
        svg.appendChild(s("path", { class: "strand front", d: a.front + b.front }));

        if (shut) {
          svg.appendChild(s("g", { class: "bar-gate" },
            s("rect", { x: 0, y: GATE, width: W, height: 62 }),
            s("text", { x: CX, y: GATE + 32, "text-anchor": "middle", "dominant-baseline": "central", text: "Not sure: ask a person" })));
          svg.appendChild(s("text", { class: "below", x: CX, y: GATE + 100, "text-anchor": "middle", text: "estimated chance it is harmful" }));
          svg.appendChild(s("text", { class: "prob", x: CX, y: GATE + 150, "text-anchor": "middle", text: core.percent(result.posterior) }));
        } else {
          svg.appendChild(s("path", { class: "gate-open", d: "M0 " + (GATE + 8) + "h34M" + (W - 34) + " " + (GATE + 8) + "h34" }));
          svg.appendChild(s("text", { class: "call-name", x: CX, y: GATE + 108, "text-anchor": "middle", text: A.CALL[result.status] }));
          svg.appendChild(s("text", { class: "prob", x: CX, y: GATE + 150, "text-anchor": "middle", text: core.percent(result.posterior) + " harmful" }));
        }
        if (focused) {
          var again = svg.querySelector('[data-rung="' + focused + '"]') || svg.querySelector("[data-rung]");
          if (again) again.focus({ preventScroll: true });
        }
      },
    };
  };
})(window);
