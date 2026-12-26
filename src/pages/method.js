/* Page 6: how the decision is made, what it cannot show, and the sources. */
(function (global) {
  "use strict";
  var VUS = global.VUS, h = VUS.h, A = global.VUSAnalysis, core = global.VUSTriage;

  var STAGES = [
    ["Evidence", "20 ACMG/AMP criteria, each used once"],
    ["Points", "1, 2, 4 or 8, negative for benign"],
    ["Probability", "odds 350^(points/8), prior 0.10"],
    ["Gate", "band, breadth, conflict, gene"],
    ["Call or refusal", "a direction, or reasons and a next step"],
    ["Report", "download or print"],
  ];

  // Published numbers, checked against a fresh run when the button is pressed.
  var CLAIMS = [
    ["Synthetic variants", "2000", function (d) { return String(d.records.length); }],
    ["Average miss (ECE): 0 is perfect, lower is better", "0.0344", function (d) { return d.m.ece.toFixed(4); }],
    ["Squared miss (Brier score): 0 is perfect, lower is better", "0.1380", function (d) { return d.m.brier.toFixed(4); }],
    ["Ranks harmful above harmless (AUROC): 0.5 is a coin flip, 1 is perfect", "0.8845", function (d) { return d.m.auroc.toFixed(4); }],
    ["Share of made-up variants that are harmful", "0.4495", function (d) { return d.m.prevalence.toFixed(4); }],
    ["Answered when not sure from 10% to 90%", "910", function (d) { return String(d.band.answered); }],
    ["Right among those", "868", function (d) { return String(d.band.correct); }],
    ["Right when always answering", "1581", function (d) { return String(d.always.correct); }],
  ];

  var LIMITS = [
    ["95.4% on 910 of 2,000 synthetic variants", "Real-world accuracy. The labels were drawn from the same points-to-probability formula the score uses, plus noise and two planted gene errors, so calibration is good by construction. This tests the machinery, not biology."],
    ["The same number", "The whole gate. Benchmark records carry no evidence cards, so only the probability band is tested. The breadth, conflict and gene rules are unit-tested, not benchmarked."],
    ["Fewer errors after refusing", "A free win. Refusing 1,090 of 2,000 keeps the easy cases and hands the hard ones back to a person."],
    ["A shut gate", "A clinical standard. The three-domain minimum, the 0.10 gene-error limit, the conflict trigger and the queue order are this project's own, unvalidated choices."],
    ["Evidence weights", "Curator judgement. Cards use the 2015 default strengths, and several criteria can describe related evidence that gets counted twice."],
    ["A tidy queue", "Fairness. Population frequency is only as representative as its databases. Under-represented ancestries collect more uncertain results, and synthetic data cannot measure that."],
  ];

  VUS.pages.method = {
    title: "Method and limits",
    mount: function (root, ctx) {
      var rows = h("tbody"), verdict = h("p", { class: "rerun-verdict", role: "status" });
      var table = h("table", { class: "claims", hidden: true },
        h("thead", null, h("tr", null, ["Number", "Published", "Computed now", "Result"].map(function (t) { return h("th", { scope: "col", text: t }); }))),
        rows);

      function rerun() {
        var records = core.generateSyntheticBenchmark({ n: 2000, seed: 20261226 });
        var policies = core.coverageAccuracy(records);
        var data = { records: records, m: core.calibrationMetrics(records), band: policies[2], always: policies[0] };
        var same = 0;
        VUS.clear(rows);
        CLAIMS.forEach(function (claim) {
          var now = claim[2](data), match = now === claim[1];
          if (match) same += 1;
          rows.appendChild(h("tr", { class: match ? "" : "differs" },
            h("th", { scope: "row", text: claim[0] }), h("td", { text: claim[1] }), h("td", { text: now }), h("td", { text: match ? "same" : "DIFFERS" })));
        });
        table.hidden = false;
        verdict.textContent = same + " of " + CLAIMS.length + " numbers came out the same, from seed 20261226, just now in this browser.";
      }

      var refs = h("ol", { class: "refs" }, global.VUSRefs.map(function (ref) {
        return h("li", { id: "ref-" + ref.n, tabindex: "-1" }, ref.text + " ", h("a", { href: ref.url, rel: "noopener", text: "Source " + ref.n }));
      }));

      function section(title) {
        return h("section", null, h("details", { class: "more" }, h("summary", null, h("h2", { text: title })), Array.prototype.slice.call(arguments, 1)));
      }

      root.appendChild(h("article", { class: "method-page" },
        h("h1", { tabindex: "-1", text: "Nothing here is about a real patient" }),
        h("p", { class: "lead" }, "The sixteen cases and the benchmark are synthetic: no patients and no genomes. The separate Real data page uses public ClinGen expert reviews of individual variants. A variant of uncertain significance must not inform medical management ", VUS.cite(1, 5), ", and neither should this prototype."),
        h("ol", { class: "pipeline" }, STAGES.map(function (stage) {
          return h("li", null, h("b", { text: stage[0] }), h("span", { text: stage[1] }));
        })),
        h("div", { class: "rerun" }, h("button", { type: "button", class: "go", text: "Re-run the benchmark here", onclick: rerun }), verdict, table),

        h("table", { class: "ledger" },
          h("caption", { text: "Limits ledger" }),
          h("thead", null, h("tr", null, h("th", { scope: "col", text: "What you see" }), h("th", { scope: "col", text: "What it does not show" }))),
          h("tbody", null, LIMITS.map(function (row) { return h("tr", null, h("th", { scope: "row", text: row[0] }), h("td", null, h("p", { text: row[1] }))); }))),

        section("Evidence, points and probability",
          h("p", null, "Evidence codes and strength levels follow the ACMG/AMP sequence-variant interpretation framework ", VUS.cite(1), "; this prototype implements a 20-code subset of it."),
          h("p", null, "Those combining rules are compatible with a naive-Bayesian classifier with exponentially scaled odds of pathogenicity, prior 0.10 and very-strong odds 350:1 ", VUS.cite(2), ". Points (±1, ±2, ±4, ±8), thresholds (10 or more pathogenic, 6 to 9 likely pathogenic, 0 to 5 uncertain, −1 to −6 likely benign, −7 or less benign) and the Uncertain probability band 0.10 to 0.90 follow the point system ", VUS.cite(2, 3), "."),
          h("p", null, "The model treats evidence items as independent. That assumption is the published framework's and ours; real criteria can count related evidence twice ", VUS.cite(2), "."),
          h("p", null, "PP3 and BP4 are fixed at supporting strength (±1). ClinGen calibrated 13 missense predictors so that a score interval earns a specific strength ", VUS.cite(4), ". This prototype does not use those thresholds, or any predictor at all.")),

        section("The gate",
          h("p", null, h("b", { text: "Published rule " }), VUS.cite(3), ": no call for 0 to +5 points."),
          h("p", null, h("b", { text: "Our rules, unvalidated" }), ": no call when evidence covers fewer than 3 of 6 domains (the stand-alone benign criterion BA1 is exempt), when at least 4 points pull each way, or when the gene's calibration error is over 0.10. The queue's priority weights are also ours. None of these come from ACMG/AMP, the point system or the reject-option literature."),
          h("p", null, "Abstaining is the reject option: giving up coverage to lower the error among answered cases ", VUS.cite(8, 9), ".")),

        section("Where this differs from the published point system",
          h("p", null, "The point values (1, 2, 4, 8), the 0.10 prior, the odds of 350 and the 0 to +5 uncertain range match Tavtigian and colleagues ", VUS.cite(2, 3), ". The differences:"),
          h("ul", null,
            h("li", { text: "BA1 (very common in the population) stands alone in the 2015 rules and has no point value in the paper. The case screens score it as −8." }),
            h("li", { text: "At exactly 6 points the computed chance is 89.99%, shown as 90.0%. The points rule answers there, as the paper intends." }),
            h("li", { text: "Only 20 codes are offered, and PP3 and BP4 stay at supporting strength." }),
            h("li", { text: "Three extra reasons to say not sure are ours and untested: fewer than 3 kinds of evidence, strong clues both ways, and a gene whose scores are often off." }))),

        section("Synthetic data and ECE",
          h("p", null, "2,000 records from a seeded generator (mulberry32, seed 20261226): a gene, a point total, a model probability, and a label drawn from the true odds, which include a per-gene offset (SYN-G4 +1.6, SYN-G5 −1.6, G2 and G3 ±0.3). The offsets are planted."),
          h("p", null, "Expected calibration error is the bin-count-weighted mean absolute gap between predicted probability and observed frequency ", VUS.cite(6), "; Guo and colleagues used reliability diagrams to show miscalibration in neural networks ", VUS.cite(7), ". We use 10 equal-width bins over the probability of pathogenicity, and empty bins add nothing.")),

        section("For scale: the real problem",
          h("p", null, "About 86% of missense variants in ClinVar were of uncertain significance (976,946 of 1,132,728, accessed August 2023) ", VUS.cite(5), ".")),

        section("Real-data protocol: specified, not run",
          h("ol", null,
            h("li", { text: "Pin one ClinVar release and record its date and checksum." }),
            h("li", { text: "Audit leakage: drop variants and predictors whose labels or training data overlap the evidence being scored." }),
            h("li", { text: "Hold out whole genes, and separately hold out by time (classified after the pinned release)." }),
            h("li", { text: "Report coverage, accuracy when answered and per-gene calibration with counts, before changing any threshold." }))),

        section("References", refs,
          h("p", null, "Resources, not evidence: ", h("a", { href: "https://www.ncbi.nlm.nih.gov/clinvar/docs/ftp_primer/", rel: "noopener", text: "ClinVar FTP primer" }), ".")),

        section("How AI was used",
          h("p", { text: "AI assistants were used to plan, write code and tests, design the interface and draft the text, including Claude (Anthropic). The scoring runs in your browser with no AI model and no network call." }))));

      var jump = ctx.arg && /^ref-\d$/.test(ctx.arg) ? ctx.arg : null;
      return {
        update: function () {
          if (!jump) return;
          var target = document.getElementById(jump);
          jump = null;
          if (target) setTimeout(function () { var box = target.closest("details"); if (box) box.open = true; target.scrollIntoView({ block: "center" }); target.focus({ preventScroll: true }); }, 0);
        },
      };
    },
  };
})(window);
