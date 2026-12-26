/* Page 4: a fine overall number, and the two genes it hides. */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, s = VUS.s, A = global.VUSAnalysis, core = global.VUSTriage;

  var LEFT, WIDTH, TOP = 16, SIZE, COUNTS, COUNT_H;
  function x(v) { return LEFT + v * WIDTH; }
  function y(v) { return TOP + (1 - v) * SIZE; }

  function plot(svg, records) {
    var m = core.calibrationMetrics(records);
    VUS.clear(svg);
    var most = Math.max.apply(null, m.bins.map(function (b) { return b.n; }));
    [0, 0.25, 0.5, 0.75, 1].forEach(function (v) {
      svg.appendChild(s("path", { class: "grid", d: "M" + x(v) + " " + y(0) + "V" + y(1) + "M" + x(0) + " " + y(v) + "H" + x(1) }));
      svg.appendChild(s("text", { x: x(v), y: y(0) + 20, "text-anchor": "middle", text: v }));
      svg.appendChild(s("text", { x: LEFT - 10, y: y(v) + 5, "text-anchor": "end", text: v }));
    });
    var empty = 0;
    m.bins.forEach(function (bin) {
      var left = x(bin.lo), w = WIDTH / m.bins.length;
      var group = s("g", { class: bin.n ? "bin" : "bin empty" });
      if (!bin.n) empty += 1;
      var height = bin.n ? Math.max(3, bin.n / most * COUNT_H) : 0;
      group.appendChild(s("rect", { class: "count", x: left + 5, y: COUNTS + COUNT_H - height, width: w - 10, height: height }));
      group.appendChild(s("text", { class: "count-n", x: left + w / 2, y: COUNTS + COUNT_H + 18, "text-anchor": "middle", text: bin.n }));
      group.appendChild(s("title", { text: bin.n
        ? "Bin " + bin.lo.toFixed(1) + " to " + bin.hi.toFixed(1) + ": " + bin.n + " variants, predicted " + bin.meanProb.toFixed(3) + ", observed " + bin.observed.toFixed(3)
        : "Bin " + bin.lo.toFixed(1) + " to " + bin.hi.toFixed(1) + ": no variants" }));
      svg.appendChild(group);
    });
    svg.appendChild(s("path", { class: "ideal", d: "M" + x(0) + " " + y(0) + "L" + x(1) + " " + y(1) }));
    m.bins.forEach(function (bin) {
      if (!bin.n) return;
      svg.appendChild(s("path", { class: "gap", d: "M" + x(bin.meanProb) + " " + y(bin.meanProb) + "V" + y(bin.observed) }));
      svg.appendChild(s("circle", { cx: x(bin.meanProb), cy: y(bin.observed), r: 9 }));
    });
    svg.appendChild(s("text", { class: "axis", x: x(0.5), y: y(0) + 42, "text-anchor": "middle", text: "predicted chance of being harmful" }));
    svg.appendChild(s("text", { class: "axis", x: 14, y: y(0.5), "text-anchor": "middle", transform: "rotate(-90 14 " + y(0.5) + ")", text: "share that really were harmful" }));
    svg.appendChild(s("text", { class: "axis", x: LEFT - 14, y: COUNTS + COUNT_H / 2, "text-anchor": "middle", transform: "rotate(-90 " + (LEFT - 14) + " " + (COUNTS + COUNT_H / 2) + ")", text: "variants" }));
    return { metrics: m, empty: empty };
  }

  VUS.pages.calibration = {
    title: "Gene check",
    mount: function (root, ctx) {
      var store = ctx.store, facts = A.facts();
      var keys = ["all"].concat(store.genes);
      var small = window.innerWidth < 560;
      LEFT = small ? 58 : 92; WIDTH = small ? 270 : 500; SIZE = small ? 270 : 400;
      COUNTS = small ? 332 : 462; COUNT_H = small ? 52 : 70;
      var svg = s("svg", { class: small ? "reliability small" : "reliability", viewBox: small ? "0 0 340 414" : "0 0 608 556", role: "img", "aria-describedby": "rel-desc" });
      var desc = h("figcaption", { id: "rel-desc" });
      var title = h("p", { class: "plot-title" });
      var inputs = {};

      var picker = h("fieldset", { class: "gene-bars" }, h("legend", { text: "Average miss for each gene. Shorter is better; the dashed line is our 0.10 limit. Pick one to chart it." }),
        keys.map(function (key) {
          var ece = key === "all" ? facts.overall.ece : facts.eceOf[key];
          var over = facts.poor.indexOf(key) >= 0;
          var input = h("input", { type: "radio", name: "cal-gene", value: key, onchange: function () { store.setCalGene(key); } });
          inputs[key] = input;
          input.setAttribute("aria-label", (key === "all" ? "All genes" : key) + ", error " + ece.toFixed(4) + (over ? ", over the limit" : ""));
          var bar = h("i", null, h("i"));
          bar.firstChild.style.width = Math.min(100, ece / 0.2 * 100) + "%";
          return h("label", { class: over ? "over" : "" }, input,
            h("span", null, h("b", { text: (key === "all" ? "All genes" : key) + (over ? " (too high)" : "") }), bar, h("em", { text: ece.toFixed(4) })));
        }));

      // The queue case this check refuses although its probability is near certain.
      var caught = h("p", { class: "caught" });

      root.appendChild(h("section", { class: "calibration-page" },
        h("h1", { tabindex: "-1", text: "The average looks fine, but two genes are badly off" }),
        h("p", { class: "lead" }, "Average miss between predicted and real, where 0 is perfect. All genes together: " + facts.overall.ece.toFixed(4) + "."),
        h("div", { class: "cal-grid" },
          h("figure", null, title, svg, desc),
          h("div", null, picker,
            h("p", { class: "planted" }, h("b", { text: "Planted by design: " }), "this shows the check working, not a discovery about any gene."),
            caught)),
        VUS.more("How this is measured, and why it matters",
          h("p", null, "When the tool says 70%, about 70 in 100 such changes should really be harmful. The average miss is called expected calibration error (ECE)."),
          h("p", null, "The generator shifts the true odds by +1.6 points in SYN-G4 and −1.6 in SYN-G5 (±0.3 in G2 and G3)."),
          h("p", null, "Technical: ECE over 10 equal-width bins, weighted by how many variants are in each ", VUS.cite(6, 7), ". It depends on the binning, so do not compare it with values from other data."),
          h("p", null, "Real tools have this problem too. Tejura and colleagues (2024) checked REVEL and BayesDel gene by gene across 3,668 disease genes. About 10% of score intervals had enough control variants to analyze, and about 70% of those exceeded the error the genome-wide calibration implies. About 22% of ClinVar missense variants of uncertain significance in those genes fell in such intervals: 100,629 for REVEL and 71,928 for BayesDel ",VUS.cite(5), "."))));

      return {
        update: function () {
          var key = store.get().calGene;
          var records = key === "all" ? facts.records : facts.records.filter(function (r) { return r.gene === key; });
          var result = plot(svg, records), m = result.metrics;
          var label = key === "all" ? "All genes" : key;
          var over = facts.poor.indexOf(key) >= 0;
          title.textContent = label + (over ? ": dots stray from the line" : ": dots stay close to the line") + " (average miss " + m.ece.toFixed(4) + ", " + VUS.num(m.n) + " made-up variants)";
          title.classList.toggle("over", over);
          desc.textContent = "A dot on the dashed line means the prediction was right on average; a red stem shows the miss. Bars underneath count the variants. " + result.empty + " of 10 groups have none, because scores are whole numbers.";
          Object.keys(inputs).forEach(function (k) { inputs[k].checked = k === key; });

          var poorCase = A.report(store).filter(function (row) {
            return facts.poor.indexOf(row.gene) >= 0 && row.decision === "refused" && parseFloat(row.posterior) > 90;
          })[0];
          VUS.clear(caught);
          if (poorCase) {
            caught.appendChild(document.createTextNode("In the queue: "));
            caught.appendChild(h("a", { href: "#/case/" + poorCase.id, text: poorCase.id }));
            caught.appendChild(document.createTextNode(" reaches " + poorCase.posterior + " and still gets no answer, because it is in " + poorCase.gene + "."));
          } else caught.textContent = "No queue case with a near-certain probability is in an over-limit gene right now.";
          VUS.announce(title.textContent);
        },
        key: function (event) {
          var step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          if (!step) return false;
          store.setCalGene(keys[(keys.indexOf(store.get().calGene) + step + keys.length) % keys.length]);
          return true;
        },
      };
    },
  };
})(window);
