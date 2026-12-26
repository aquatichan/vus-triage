"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../src/lib/core.js");

test("classifyPoints follows Tavtigian thresholds", () => {
  assert.equal(core.classifyPoints(10), "Pathogenic");
  assert.equal(core.classifyPoints(16), "Pathogenic");
  assert.equal(core.classifyPoints(9), "Likely pathogenic");
  assert.equal(core.classifyPoints(6), "Likely pathogenic");
  assert.equal(core.classifyPoints(5), "VUS");
  assert.equal(core.classifyPoints(0), "VUS");
  assert.equal(core.classifyPoints(-1), "Likely benign");
  assert.equal(core.classifyPoints(-6), "Likely benign");
  assert.equal(core.classifyPoints(-7), "Benign");
});

test("posteriorFromPoints is monotonic and anchored at thresholds", () => {
  let prev = -1;
  for (let p = -12; p <= 16; p++) {
    const post = core.posteriorFromPoints(p);
    assert.ok(post > prev, `posterior should increase at ${p}`);
    assert.ok(post > 0 && post < 1);
    prev = post;
  }
  // 6 points (Likely pathogenic floor) ≈ 0.90; 10 points ≈ 0.99; 0 points = prior.
  assert.ok(Math.abs(core.posteriorFromPoints(6) - 0.9) < 0.02);
  assert.ok(core.posteriorFromPoints(10) > 0.98);
  assert.ok(Math.abs(core.posteriorFromPoints(0) - 0.1) < 1e-9);
  assert.throws(() => core.posteriorFromPoints(3, 0));
  assert.throws(() => core.posteriorFromPoints(3, 1));
});

test("pointsFor respects direction and strength override", () => {
  assert.equal(core.pointsFor("PVS1"), 8);
  assert.equal(core.pointsFor("PP3"), 1);
  assert.equal(core.pointsFor("BA1"), -8);
  assert.equal(core.pointsFor("BP4"), -1);
  assert.equal(core.pointsFor("PM2", "supporting"), 1); // strength downgrade
  assert.throws(() => core.pointsFor("XX9"));
  assert.throws(() => core.pointsFor("PP3", "enormous"));
});

test("evaluateVariant: VUS-band variant abstains with reasons", () => {
  const r = core.evaluateVariant({
    id: "SYN-T1", gene: "SYN-G1",
    evidence: [{ code: "PM2" }, { code: "PP3" }, { code: "PP1" }],
  });
  assert.equal(r.points, 4);
  assert.equal(r.category, "VUS");
  assert.equal(r.abstain, true);
  assert.ok(r.abstainReasons.includes("posterior-in-vus-band"));
  assert.equal(r.directionalCall, null);
  assert.equal(r.domainCount, 3);
  assert.deepEqual(r.nextBestEvidence, { direction: "pathogenic", pointsNeeded: 2 });
});

test("evaluateVariant: strong multi-domain evidence gives a directional call", () => {
  const r = core.evaluateVariant({
    id: "SYN-T2", gene: "SYN-G1",
    evidence: [{ code: "PVS1" }, { code: "PM2" }, { code: "PP3" }],
  });
  assert.equal(r.points, 11);
  assert.equal(r.category, "Pathogenic");
  assert.equal(r.abstain, false);
  assert.equal(r.directionalCall, "pathogenic-leaning");
});

test("evaluateVariant: benign-leaning call requires breadth too", () => {
  const broad = core.evaluateVariant({
    id: "SYN-T3", gene: "SYN-G1",
    evidence: [{ code: "BS1" }, { code: "BP4" }, { code: "BS3" }],
  });
  assert.equal(broad.points, -9);
  assert.equal(broad.category, "Benign");
  assert.equal(broad.abstain, false);
  assert.equal(broad.directionalCall, "benign-leaning");

  // BA1 is stand-alone benign in ACMG/AMP: one domain is enough.
  const narrow = core.evaluateVariant({
    id: "SYN-T4", gene: "SYN-G1",
    evidence: [{ code: "BA1" }],
  });
  assert.equal(narrow.abstain, false);
  assert.equal(narrow.directionalCall, "benign-leaning");
  // ...but a non-BA1 single-domain variant still abstains on breadth.
  const thin = core.evaluateVariant({
    id: "SYN-T4b", gene: "SYN-G1",
    evidence: [{ code: "BS1" }],
  });
  assert.equal(thin.abstain, true);
  assert.ok(thin.abstainReasons.includes("insufficient-evidence-breadth"));
});

test("evaluateVariant: conflicting strong evidence forces abstain", () => {
  const r = core.evaluateVariant({
    id: "SYN-T5", gene: "SYN-G1",
    evidence: [{ code: "PS3" }, { code: "BS1" }, { code: "PP3" }, { code: "PM2" }],
  });
  assert.equal(r.conflict, true);
  assert.equal(r.abstain, true);
  assert.ok(r.abstainReasons.includes("conflicting-strong-evidence"));
});

test("evaluateVariant: poor gene calibration forces abstain even when confident", () => {
  const r = core.evaluateVariant({
    id: "SYN-T6", gene: "SYN-G4", geneCalibration: "poor",
    evidence: [{ code: "PVS1" }, { code: "PM2" }, { code: "PP3" }],
  });
  assert.equal(r.category, "Pathogenic");
  assert.equal(r.abstain, true);
  assert.ok(r.abstainReasons.includes("gene-calibration-poor"));
  assert.equal(r.directionalCall, null);
});

test("sortQueue puts actionable near-threshold abstentions first", () => {
  const queue = core.sortQueue([
    { id: "done", gene: "SYN-G1", evidence: [{ code: "PVS1" }, { code: "PM2" }, { code: "PP3" }] },
    { id: "near", gene: "SYN-G1", evidence: [{ code: "PM2" }, { code: "PP3" }, { code: "PP1" }, { code: "PP4" }] },
    { id: "empty", gene: "SYN-G1", evidence: [] },
  ]);
  assert.equal(queue[0].id, "near");
  assert.ok(queue[0].priority > queue[queue.length - 1].priority);
});

test("synthetic benchmark is deterministic and labeled synthetic", () => {
  const a = core.generateSyntheticBenchmark({ n: 500, seed: 42 });
  const b = core.generateSyntheticBenchmark({ n: 500, seed: 42 });
  assert.deepEqual(a, b);
  assert.ok(a.every((r) => r.synthetic === true));
  assert.ok(a.every((r) => r.label === 0 || r.label === 1));
  assert.ok(a.every((r) => r.modelProb > 0 && r.modelProb < 1));
  const c = core.generateSyntheticBenchmark({ n: 500, seed: 43 });
  assert.notDeepEqual(a.map((r) => r.label), c.map((r) => r.label));
});

test("calibrationMetrics on a hand-checkable set", () => {
  const records = [
    { modelProb: 0.9, label: 1 },
    { modelProb: 0.9, label: 1 },
    { modelProb: 0.1, label: 0 },
    { modelProb: 0.1, label: 0 },
  ];
  const m = core.calibrationMetrics(records);
  assert.equal(m.n, 4);
  assert.equal(m.prevalence, 0.5);
  assert.ok(Math.abs(m.ece - 0.1) < 1e-9);
  assert.ok(Math.abs(m.brier - 0.01) < 1e-9);
  assert.equal(m.auroc, 1);
  assert.throws(() => core.calibrationMetrics([]));
});

test("coverageAccuracy: abstaining trades coverage for accuracy (synthetic, seed-pinned)", () => {
  const records = core.generateSyntheticBenchmark({ n: 2000, seed: 20261226 });
  const rows = core.coverageAccuracy(records);
  assert.equal(rows[0].coverage, 1);
  for (let i = 1; i < rows.length; i++) {
    assert.ok(rows[i].coverage < rows[i - 1].coverage, "coverage should fall as band widens");
    assert.ok(
      rows[i].accuracyWhenAnswered > rows[i - 1].accuracyWhenAnswered,
      "accuracy-when-answered should rise as band widens"
    );
  }
  // The VUS-band abstention rule, specifically:
  const vus = rows[2];
  assert.ok(vus.accuracyWhenAnswered > rows[0].accuracyWhenAnswered + 0.1);
});

test("per-gene calibration exposes miscalibration the overall ECE masks (synthetic)", () => {
  const records = core.generateSyntheticBenchmark({ n: 2000, seed: 20261226 });
  const overall = core.calibrationMetrics(records);
  const perGene = core.perGeneCalibration(records);
  const worst = Math.max(...perGene.map((g) => g.ece));
  assert.ok(worst > overall.ece * 2, `worst-gene ECE ${worst} should dwarf overall ${overall.ece}`);
  const flagged = perGene.filter((g) => g.ece > 0.1).map((g) => g.gene);
  assert.deepEqual(flagged.sort(), ["SYN-G4", "SYN-G5"]);
});

test("nextBestEvidence: cheapest direction inside VUS, null outside it", () => {
  // 2 points: benign threshold is 3 away, pathogenic 4 — cheapest is benign.
  const vus = core.evaluateVariant({
    id: "SYN-T7", gene: "SYN-G1",
    evidence: [{ code: "PM2" }, { code: "PP3" }, { code: "BP4" }],
  });
  assert.deepEqual(vus.nextBestEvidence, { direction: "benign", pointsNeeded: 3 });
  // Already Benign but abstaining on gene calibration: more points resolve
  // nothing, so no "cheapest evidence" may be claimed.
  const benign = core.evaluateVariant({
    id: "SYN-T8", gene: "SYN-G5", geneCalibration: "poor",
    evidence: [{ code: "BS1" }, { code: "BP4" }, { code: "BS4" }],
  });
  assert.equal(benign.category, "Benign");
  assert.equal(benign.abstain, true);
  assert.equal(benign.nextBestEvidence, null);
});

test("duplicate evidence codes count once; 6-point floor is directional", () => {
  const dup = core.evaluateVariant({
    id: "SYN-T9", gene: "SYN-G1",
    evidence: [{ code: "PVS1" }, { code: "PVS1" }, { code: "PM2" }, { code: "PP3" }],
  });
  assert.equal(dup.points, 11);
  // PS3 (+4) + PP3 (+1) + PP4 (+1) = 6 points, 3 domains: Likely pathogenic
  // floor must not abstain on a 0.8999-vs-0.90 rounding hair.
  const floor = core.evaluateVariant({
    id: "SYN-T10", gene: "SYN-G1",
    evidence: [{ code: "PS3" }, { code: "PP3" }, { code: "PP4" }],
  });
  assert.equal(floor.points, 6);
  assert.equal(floor.abstain, false);
  assert.equal(floor.directionalCall, "pathogenic-leaning");
});
