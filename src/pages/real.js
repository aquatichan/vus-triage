/* Real data: the app's point system against public ClinGen expert-panel reviews. */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, R = global.VUSErepo;

  var EXPERT = [["harmful", "Experts said harmful"], ["uncertain", "Experts said uncertain"], ["harmless", "Experts said harmless"]];
  var TOOL = [["harmful", "likely harmful"], ["uncertain", "not sure"], ["harmless", "likely harmless"]];

  function total(row) { return row.harmful + row.uncertain + row.harmless; }
  function pct(n, of) { return (n / of * 100).toFixed(1) + "%"; }

  VUS.pages.real = {
    title: "Real data",
    mount: function (root) {
      var t = R.table;
      var agree = t.harmful.harmful + t.harmless.harmless;
      var toolAnswers = EXPERT.reduce(function (s, e) { return s + t[e[0]].harmful + t[e[0]].harmless; }, 0);
      var bothDecided = agree + t.harmful.harmless + t.harmless.harmful;
      var notSure = EXPERT.reduce(function (s, e) { return s + t[e[0]].uncertain; }, 0);
      var n = VUS.num;

      var chart = h("div", { class: "real-chart" },
        h("ul", { class: "legend" }, TOOL.map(function (k) { return h("li", null, h("i", { class: k[0] }), "App: " + k[1]); })),
        EXPERT.map(function (e) {
          var row = t[e[0]], all = total(row);
          return h("div", { class: "real-row" },
            h("h3", { text: e[1] + " (" + n(all) + ")" }),
            h("div", { class: "stack", "aria-hidden": "true" }, TOOL.map(function (k) {
              var bar = h("i", { class: k[0] });
              bar.style.width = row[k[0]] / all * 100 + "%";
              return bar;
            })),
            h("p", { text: TOOL.map(function (k) { return "App " + k[1] + ": " + n(row[k[0]]) + " (" + pct(row[k[0]], all) + ")"; }).join(". ") + "." }));
        }));

      root.appendChild(h("section", { class: "real-page" },
        h("h1", { tabindex: "-1", text: "On real expert reviews, the score rarely points the opposite way" }),
        h("p", { class: "lead" }, "Real, public ClinGen expert reviews, all " + n(R.included) + " usable ones, scored with this app's points."),
        h("ul", { class: "headline" }, [
          [n(toolAnswers), "answered by the app (" + pct(toolAnswers, R.included) + ")"],
          [n(notSure), "left as “not sure” (" + pct(notSure, R.included) + ")"],
          [n(agree) + " of " + n(bothDecided), "matched, when experts and app both gave a direction"],
          [n(t.uncertain.harmless), "called harmless by the app where experts said uncertain"],
        ].map(function (row) { return h("li", null, h("b", { text: row[0] }), h("span", { text: row[1] })); })),
        chart,
        h("h2", { text: "Why this is not proof the tool is right" }),
        h("p", null, "The experts build their decisions from these same codes. This shows the arithmetic agrees with them, not that it is right about biology. It is also not the whole tool: its extra rules are not applied."),
        VUS.more("Details, limits and the scoring rule",
          h("p", null, "ClinGen expert panels are groups of specialists who review gene changes and publish each decision with the clue codes they used. Panels adjust the rules for each gene, and reviewed variants are not a random sample of what a clinic sees."),
          h("p", null, "Why " + n(t.uncertain.harmless) + " were called harmless where experts said uncertain: the point system lets one weak clue decide. " + R.split.atMinusOne + " of them scored exactly −1, and " + R.split.onlyBP4 + " of those rest on a single computer prediction, which the experts did not count as enough."),
          h("p", null, "Counting every answer it gave, " + n(agree) + " of " + n(toolAnswers) + " (" + pct(agree, toolAnswers) + ") matched the experts."),
          h("p", null, "A score of −1 is the very edge of the harmless range. Tavtigian and colleagues note that one could argue this line should be −2 ", VUS.cite(3), ". We noticed this after seeing the results and did not change the rule."),
          h("p", null, "The rule, written before scoring: all records, no sampling. Left out: " + R.excluded.retracted + " retracted and " + R.excluded.noCodes + " with no clue codes. Each code counts at its stated strength. 6 or more points is likely harmful, −1 or less likely harmless, 0 to 5 not sure. The app's three extra rules and its gene check are not applied: " + n(R.limits.useOtherCodes) + " reviews use codes outside the app's 20, and on the other " + n(R.limits.appCodeRecords) + " its full rules would say not sure on " + pct(R.limits.fullRulesRefused, R.limits.appCodeRecords) + "."),
          h("p", null, "Data: ", h("a", { href: "https://erepo.clinicalgenome.org/evrepo/", rel: "noopener", text: "ClinGen Evidence Repository" }),
            ", free to reuse (CC0), accessed December 25, 2026. Recompute with scripts/score-erepo.js."))));
      return { update: function () {} };
    },
  };
})(window);
