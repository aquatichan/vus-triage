/* Page 5: move the abstain band and watch coverage trade against accuracy. */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, s = VUS.s, A = global.VUSAnalysis, core = global.VUSTriage;

  var LEFT, WIDTH, TOP = 30, HEIGHT, LOW = 0.75, small;
  function x(v) { return LEFT + v * WIDTH; }
  function y(v) { return TOP + (1 - (v - LOW) / (1 - LOW)) * HEIGHT; }

  VUS.pages.coverage = {
    title: "Not sure",
    mount: function (root, ctx) {
      var store = ctx.store, facts = A.facts(), curve = A.tradeoff();
      var total = facts.records.length, always = facts.policies[0];

      // A phone gets its own drawing, so the lettering is not shrunk with it.
      small = window.innerWidth < 560;
      LEFT = small ? 54 : 94; WIDTH = small ? 266 : 590; HEIGHT = small ? 260 : 390;
      var W = small ? 340 : 710;
      var svg = s("svg", { class: small ? "curve small" : "curve", viewBox: "0 0 " + W + (small ? " 350" : " 480"), role: "img", "aria-describedby": "curve-desc" });
      [0.75, 0.8, 0.85, 0.9, 0.95, 1].forEach(function (v) {
        svg.appendChild(s("path", { class: "grid", d: "M" + x(0) + " " + y(v) + "H" + x(1) }));
        svg.appendChild(s("text", { x: LEFT - 10, y: y(v) + 5, "text-anchor": "end", text: Math.round(v * 100) + "%" }));
      });
      [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
        svg.appendChild(s("text", { x: x(v), y: y(LOW) + 24, "text-anchor": "middle", text: v * 100 + "%" }));
      });
      svg.appendChild(s("path", { class: "base", d: "M" + x(0) + " " + y(LOW) + "H" + x(1) }));
      curve.forEach(function (p) { svg.appendChild(s("circle", { class: "dot", cx: x(p.coverage), cy: y(p.accuracy), r: 5 })); });
      // The two published policies stay labelled wherever the slider is.
      [[curve[9], "start", small ? 6 : 14, -12], [curve[49], "end", -4, -18]].forEach(function (mark) {
        var p = mark[0];
        svg.appendChild(s("circle", { class: "pin", cx: x(p.coverage), cy: y(p.accuracy), r: 9 }));
        svg.appendChild(s("text", { class: "pin-name", x: x(p.coverage) + mark[2], y: y(p.accuracy) + mark[3], "text-anchor": mark[1],
          text: p.t === 0.5
            ? (small ? "always: " : "always answer: ") + core.percent(p.accuracy) + " right"
            : core.percent(p.accuracy) + " right" + (small ? "" : ", answering " + core.percent(p.coverage)) }));
      });
      var guide = s("path", { class: "guide" }), here = s("circle", { class: "here", r: 13 });
      svg.appendChild(guide);
      svg.appendChild(here);
      svg.appendChild(s("text", { class: "axis", x: x(0.5), y: y(LOW) + 50, "text-anchor": "middle", text: "share of cases it answers" }));
      svg.appendChild(s("text", { class: "axis", x: small ? 12 : 16, y: TOP + HEIGHT / 2, "text-anchor": "middle", transform: "rotate(-90 " + (small ? 12 : 16) + " " + (TOP + HEIGHT / 2) + ")", text: "share of answers that are right" }));

      // Drag along the plot: the nearest policy by coverage is selected.
      function pick(event) {
        var box = svg.getBoundingClientRect();
        var coverage = ((event.clientX - box.left) / box.width * (small ? 340 : 710) - LEFT) / WIDTH;
        var best = curve.reduce(function (a, b) { return Math.abs(b.coverage - coverage) < Math.abs(a.coverage - coverage) ? b : a; });
        store.setBand(best.t);
      }
      svg.addEventListener("pointerdown", function (event) {
        if (event.button !== 0) return;
        svg.setPointerCapture(event.pointerId);
        pick(event);
      });
      svg.addEventListener("pointermove", function (event) {
        if (svg.hasPointerCapture && svg.hasPointerCapture(event.pointerId)) pick(event);
      });

      var slider = h("input", { type: "range", id: "band", min: "0.01", max: "0.5", step: "0.01", oninput: function () { store.setBand(slider.value); } });
      var bandText = h("label", { for: "band", class: "band-label" });
      var presets = facts.policies.map(function (p) {
        return h("button", { type: "button", value: p.lo, text: p.lo === 0.5 ? "Always answer" : "Not sure " + Math.round(p.lo * 100) + "–" + Math.round(p.hi * 100) + "%", onclick: function () { store.setBand(p.lo); } });
      });
      var big = h("p", { class: "big" }), of = h("p", { class: "of" }), queueNow = h("p", { class: "queue-now" });
      var desc = h("p", { class: "sr", id: "curve-desc" });

      root.appendChild(h("section", { class: "coverage-page" },
        h("h1", { tabindex: "-1", text: "Saying “not sure” makes its answers more accurate" }),
        h("div", { class: "cov-grid" },
          h("figure", null, svg, desc,
            h("figcaption", null, "Each dot is one setting of how sure the tool must be. Higher is more accurate; further right answers more cases.")),
          h("div", { class: "cov-side" },
            h("div", { class: "count" }, big, of),
            h("p", { class: "base" }, "If forced to answer all " + VUS.num(always.answered) + ": " + VUS.num(always.correct) + " correct, " + core.percent(always.accuracyWhenAnswered)),
            h("div", { class: "band-control" }, bandText, slider, h("div", { class: "presets", role: "group", "aria-label": "Tested bands" }, presets)),
            )),
        VUS.more("About this chart", queueNow,
        h("p", { class: "rationale" }, "The default, not sure from 10% to 90%, is the published Uncertain range ", VUS.cite(3), ". It was not tuned to be the best setting; that would need real costs and true probabilities ", VUS.cite(8, 9), ".")),
        h("p", { class: "disclosure" }, h("b", { text: "What this measures. " }), "Only the 10% to 90% rule, on made-up records with no individual clues. It does not test the three other rules. Deciding by score instead differs at the edges: then " +
          VUS.num(facts.point.correct) + " of " + VUS.num(facts.point.answered) + " are right (" + core.percent(facts.point.accuracyWhenAnswered) + ", answering " + core.percent(facts.point.coverage) + ").")));

      return {
        update: function () {
          var t = store.get().band;
          var p = curve[Math.round(t * 100) - 1];
          here.setAttribute("cx", x(p.coverage));
          here.setAttribute("cy", y(p.accuracy));
          guide.setAttribute("d", "M" + x(p.coverage) + " " + y(p.accuracy) + "V" + y(LOW));
          slider.value = t;
          var words = t === 0.5 ? "Answer everything, split at 50%" : "Say “not sure” when the chance of harm is from " + Math.round(t * 100) + "% to " + Math.round(p.hi * 100) + "%";
          bandText.textContent = words;
          slider.setAttribute("aria-valuetext", words);
          big.textContent = VUS.num(p.correct);
          of.textContent = "right out of " + VUS.num(p.answered) + " answered: " + core.percent(p.accuracy) + " accuracy, answering " + core.percent(p.coverage) + " of cases (coverage). " +
            (p.answered === total ? "Nothing goes to a person." : VUS.num(total - p.answered) + " go to a person.");
          presets.forEach(function (b) { b.setAttribute("aria-pressed", String(Number(b.value) === t)); });
          desc.textContent = words + ". " + of.textContent;
          var refused = A.report(store).filter(function (row) { return row.decision === "refused"; }).length;
          queueNow.textContent = "The 16 example cases use stricter rules (" + (16 - refused) + " answered, " + refused + " not sure), so this slider does not change them.";
          VUS.announce(VUS.num(p.correct) + " " + of.textContent);
        },
        key: function (event) {
          var step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          if (!step) return false;
          store.setBand(store.get().band + step * 0.01);
          return true;
        },
      };
    },
  };
})(window);
