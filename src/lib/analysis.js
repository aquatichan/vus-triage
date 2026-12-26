/*
 * Everything the pages show that is derived from core.js: the cached benchmark,
 * the gate's verdict in words, and the triage report. No scoring math lives here.
 * The cases and benchmark here are SYNTHETIC. Not for clinical use.
 */
(function (global) {
  "use strict";
  var node = typeof module !== "undefined" && module.exports;
  var core = node ? require("./core.js") : global.VUSTriage;
  var QUEUE = node ? require("./queue.js") : global.VUSQueue;

  var FOOTER = "Synthetic practice cases. Not for clinical use. Framework: Richards et al. 2015; points: Tavtigian et al. 2020.";
  var CALL = {
    empty: "Nothing to weigh",
    abstain: "Not sure",
    pathogenic: "Likely harmful",
    benign: "Likely harmless",
  };
  var DECISION = { empty: "refused", abstain: "refused", pathogenic: "leans pathogenic", benign: "leans benign" };

  var cache = null;
  function facts() {
    if (cache) return cache;
    var records = core.generateSyntheticBenchmark({ n: 2000, seed: 20261226 });
    var perGene = core.perGeneCalibration(records);
    var eceOf = {};
    perGene.forEach(function (g) { eceOf[g.gene] = g.ece; });
    cache = {
      records: records,
      overall: core.calibrationMetrics(records),
      perGene: perGene,
      eceOf: eceOf,
      poor: core.poorGenes(records),
      policies: core.coverageAccuracy(records),
      point: core.pointRuleAccuracy(records),
      // Planted by the generator (core.js): shown so nobody mistakes it for a finding.
      offsets: { "SYN-G1": 0, "SYN-G2": 0.3, "SYN-G3": -0.3, "SYN-G4": 1.6, "SYN-G5": -1.6 },
    };
    return cache;
  }

  var curve = null;
  // One row per lower band edge 0.01 … 0.50. At 0.50 everything is answered.
  function tradeoff() {
    if (curve) return curve;
    var records = facts().records;
    curve = [];
    for (var i = 1; i <= 50; i++) {
      var t = i / 100;
      var row = core.coverageAccuracy(records, [{ lo: t, hi: i === 50 ? 0.5 : 1 - t }])[0];
      curve.push({
        t: t, hi: i === 50 ? 0.5 : (100 - i) / 100,
        answered: row.answered, correct: row.correct,
        coverage: row.coverage, accuracy: row.accuracyWhenAnswered,
      });
    }
    return curve;
  }

  function judged(v) {
    return {
      id: v.id, gene: v.gene, evidence: v.evidence,
      geneCalibration: facts().poor.indexOf(v.gene) >= 0 ? "poor" : "ok",
    };
  }

  function judge(v) {
    var r = core.evaluateVariant(judged(v));
    r.status = !v.evidence.length ? "empty"
      : r.abstain ? "abstain"
        : r.directionalCall === "pathogenic-leaning" ? "pathogenic" : "benign";
    return r;
  }

  function signed(n) { return n > 0 ? "+" + n : n < 0 ? "−" + -n : "0"; }

  // "framework" = the published uncertain band. "ours" = an unvalidated project rule.
  function reasons(r, gene) {
    return r.abstainReasons.map(function (code) {
      if (code === "posterior-in-vus-band") {
        return { code: code, basis: "framework", text: "Score " + signed(r.points) + " is in the not-sure range (0 to +5)" };
      }
      if (code === "insufficient-evidence-breadth") {
        return { code: code, basis: "ours", text: "Only " + r.domainCount + " of 6 kinds of evidence; we ask for 3" };
      }
      if (code === "conflicting-strong-evidence") {
        return { code: code, basis: "ours", text: "Strong clues disagree: " + signed(r.posPoints) + " harmful, " + signed(r.negPoints) + " harmless" };
      }
      return { code: code, basis: "ours", text: "Scores for " + gene + " are often off: average miss " + facts().eceOf[gene].toFixed(3) + " (0 is perfect, our limit 0.10)" };
    });
  }

  function list(codes) {
    return codes.length < 2 ? codes.join("") : codes.slice(0, -1).join(", ") + " or " + codes[codes.length - 1];
  }

  // What would change a refusal, found by trying every card.
  function nextEvidence(v, r) {
    var none = { add: [], remove: [] };
    if (!r.abstain) return Object.assign(none, { kind: "open", text: "Nothing needed: it already answers." });
    if (!v.evidence.length) return Object.assign(none, { kind: "empty", text: "Any evidence: the scale is empty." });
    if (r.abstainReasons.indexOf("gene-calibration-poor") >= 0) {
      return Object.assign(none, { kind: "gene", text: "No evidence card can change this. " + v.gene + " needs better calibration first." });
    }
    var add = core.resolvingEvidence(judged(v));
    var remove = core.resolvingRemovals(judged(v));
    var parts = [];
    if (add.length) {
      parts.push("Adding " + list(add.slice(0, 4)) + (add.length > 4 ? " (or " + (add.length - 4) + " others)" : "") + " would let it answer.");
    }
    if (remove.length) parts.push("Re-check " + list(remove) + ": without it, it would answer.");
    if (!parts.length) {
      parts.push(r.conflict ? "No single item settles it: the conflict has to be resolved." : "More than one new line of evidence.");
    }
    return { add: add, remove: remove, kind: add.length || remove.length ? "change" : "hard", text: parts.join(" ") };
  }

  var order = null;
  // Fixed from the seeded queue so rows do not jump while someone experiments.
  function priorityOrder() {
    if (!order) order = core.sortQueue(QUEUE.map(judged)).map(function (r) { return r.id; });
    return order;
  }

  function report(store) {
    return priorityOrder().map(function (id) {
      var v = store.caseOf(id);
      var r = judge(v);
      return {
        id: id,
        gene: v.gene,
        evidence: v.evidence.map(function (e) { return e.code; }).join(" "),
        points: r.points,
        posterior: core.percent(r.posterior),
        decision: DECISION[r.status],
        reasons: reasons(r, v.gene).map(function (x) { return "[" + (x.basis === "ours" ? "our rule" : "published rule") + "] " + x.text; }),
        next: nextEvidence(v, r).text,
        edited: v.edited,
      };
    });
  }

  var COLUMNS = ["id", "gene", "evidence", "points", "posterior", "decision", "reasons", "next", "edited"];

  function cell(value) {
    var text = Array.isArray(value) ? value.join("; ") : String(value);
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function toCSV(rows) {
    var lines = [COLUMNS.join(",")];
    rows.forEach(function (row) { lines.push(COLUMNS.map(function (k) { return cell(row[k]); }).join(",")); });
    lines.push(cell(FOOTER));
    return lines.join("\r\n") + "\r\n";
  }

  function toJSON(rows) {
    return JSON.stringify({ tool: "VUS Triage", synthetic: true, seed: 20261226, cases: rows, note: FOOTER }, null, 2) + "\n";
  }

  function toText(rows) {
    var refused = rows.filter(function (r) { return r.decision === "refused"; }).length;
    var out = ["VUS Triage: triage report", (rows.length - refused) + " called, " + refused + " refused, of " + rows.length + " synthetic cases.", ""];
    rows.forEach(function (r) {
      out.push(r.id + " | " + r.gene + " | " + (r.evidence || "no evidence") + " | " + signed(r.points) + " points | " + r.posterior + " | " + r.decision + (r.edited ? " | edited" : ""));
      r.reasons.forEach(function (reason) { out.push("  why: " + reason); });
      out.push("  next: " + r.next);
    });
    out.push("", FOOTER);
    return out.join("\n") + "\n";
  }

  var api = {
    FOOTER: FOOTER, CALL: CALL, DECISION: DECISION,
    facts: facts, tradeoff: tradeoff, judged: judged, judge: judge, signed: signed,
    reasons: reasons, nextEvidence: nextEvidence, priorityOrder: priorityOrder,
    report: report, toCSV: toCSV, toJSON: toJSON, toText: toText,
  };
  if (node) module.exports = api;
  global.VUSAnalysis = api;
})(typeof window !== "undefined" ? window : globalThis);
