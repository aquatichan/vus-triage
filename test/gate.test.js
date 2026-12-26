"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../src/lib/core.js");
const QUEUE = require("../src/lib/queue.js");

const records = core.generateSyntheticBenchmark({ n: 2000, seed: 20261226 });
const near = (a, b) => assert.equal(a.toFixed(4), b);
const codes = (list) => list.map((c) => ({ code: c }));

test("published numbers are pinned exactly (synthetic benchmark)", () => {
  const m = core.calibrationMetrics(records);
  near(m.ece, "0.0344");
  near(m.brier, "0.1380");
  near(m.auroc, "0.8845");
  const gene = Object.fromEntries(core.perGeneCalibration(records).map((g) => [g.gene, g]));
  near(gene["SYN-G4"].ece, "0.1404");
  near(gene["SYN-G5"].ece, "0.1484");
  const rows = core.coverageAccuracy(records);
  assert.deepEqual([rows[0].answered, rows[0].correct], [2000, 1581]);
  assert.deepEqual([rows[2].answered, rows[2].correct], [910, 868]);
});

test("the queue's point rule is reported separately from the probability band", () => {
  const r = core.pointRuleAccuracy(records);
  assert.deepEqual([r.answered, r.correct], [878, 838]);
  assert.equal((100 * r.accuracyWhenAnswered).toFixed(1), "95.4");
  assert.equal((100 * r.coverage).toFixed(1), "43.9");
});

test("coverage can also refuse the flagged genes, over the same 2000 denominator", () => {
  const [row] = core.coverageAccuracy(records, [
    { lo: 0.1, hi: 0.9, skipGenes: ["SYN-G4", "SYN-G5"] },
  ]);
  assert.equal(row.coverage, row.answered / 2000);
  assert.ok(row.answered < 910);
  assert.ok(row.correct <= row.answered);
});

test("bandCall is the single source of truth for the per-mark proof view", () => {
  const band = { lo: 0.1, hi: 0.9 };
  const answered = records.filter((r) => core.bandCall(r, band) !== null);
  assert.equal(answered.length, 910);
  assert.equal(core.bandCall({ modelProb: 0.5, gene: "g" }, { lo: 0.5, hi: 0.5 }), 1);
  assert.equal(core.bandCall({ modelProb: 0.4, gene: "g" }, { lo: 0.5, hi: 0.5 }), 0);
});

test("poor genes are computed from the benchmark, not typed by hand", () => {
  assert.equal(core.GENE_ECE_LIMIT, 0.1);
  assert.deepEqual(core.poorGenes(records), ["SYN-G4", "SYN-G5"]);
});

test("mutually exclusive evidence is detected in both directions", () => {
  assert.deepEqual(core.excludedBy("BS1", codes(["PM2", "PP3"])), ["PM2"]);
  assert.deepEqual(core.excludedBy("PM2", codes(["BS1"])), ["BS1"]);
  assert.deepEqual(core.excludedBy("BP4", codes(["PP3"])), ["PP3"]);
  // A variant is one type: null, missense or synonymous.
  assert.deepEqual(core.excludedBy("BP7", codes(["PVS1", "PM5"])), ["PVS1", "PM5"]);
  assert.deepEqual(core.excludedBy("PP1", codes(["PM2"])), []);
  assert.deepEqual(core.excludedBy("PM2", codes(["PM2"])), []);
});

test("every seed queue variant is internally coherent and uniquely named", () => {
  assert.equal(QUEUE.length, 16);
  assert.equal(new Set(QUEUE.map((v) => v.id)).size, 16);
  for (const v of QUEUE) {
    for (const item of v.evidence) {
      assert.deepEqual(core.excludedBy(item.code, v.evidence), [], `${v.id} ${item.code}`);
    }
  }
});

test("resolvingEvidence lists only cards that really open the gate", () => {
  const v = { id: "t", gene: "SYN-G1", evidence: codes(["PM2", "PP3", "PP1", "PP4"]) }; // 5 points
  const found = core.resolvingEvidence(v);
  assert.ok(found.length > 0);
  for (const code of found) {
    assert.deepEqual(core.excludedBy(code, v.evidence), []);
    const after = core.evaluateVariant({ ...v, evidence: v.evidence.concat({ code }) });
    assert.equal(after.abstain, false, code);
  }
  // Cheapest first.
  const size = found.map((c) => Math.abs(core.pointsFor(c)));
  assert.deepEqual(size, [...size].sort((a, b) => a - b));
});

test("no single card resolves a conflict or a miscalibrated gene", () => {
  const conflict = { id: "c", gene: "SYN-G1", evidence: codes(["PS3", "BS2", "PP3", "PM2"]) };
  assert.equal(core.evaluateVariant(conflict).conflict, true);
  assert.deepEqual(core.resolvingEvidence(conflict), []);
  const badGene = { id: "g", gene: "SYN-G4", geneCalibration: "poor", evidence: codes(["PM2", "PP1"]) };
  assert.deepEqual(core.resolvingEvidence(badGene), []);
  // Already answering: nothing to resolve.
  assert.deepEqual(core.resolvingEvidence({ id: "d", gene: "SYN-G1", evidence: codes(["BA1"]) }), []);
});

test("the hero case flips when one card leaves the scale", () => {
  const hero = QUEUE.find((v) => v.id === "SYN-Q04");
  const before = core.evaluateVariant(hero);
  assert.equal(before.abstain, true);
  assert.equal(before.conflict, true);
  const after = core.evaluateVariant({ ...hero, evidence: hero.evidence.filter((e) => e.code !== "BS2") });
  assert.equal(after.abstain, false);
  assert.equal(after.directionalCall, "pathogenic-leaning");
});

test("resolvingRemovals names every card whose removal opens the gate", () => {
  const hero = QUEUE.find((v) => v.id === "SYN-Q04");
  // Either side of the conflict: the two removals land on opposite calls.
  assert.deepEqual(core.resolvingRemovals(hero), ["PS3", "BS2"]);
  const without = (code) => core.evaluateVariant({ ...hero, evidence: hero.evidence.filter((e) => e.code !== code) });
  assert.equal(without("BS2").directionalCall, "pathogenic-leaning");
  assert.equal(without("PS3").directionalCall, "benign-leaning");
  assert.deepEqual(core.resolvingRemovals({ id: "d", gene: "SYN-G1", evidence: codes(["BA1"]) }), []);
});

test("percent rounds half up, so 1581 of 2000 reads 79.1", () => {
  assert.equal(core.percent(1581 / 2000), "79.1%");
  assert.equal(core.percent(868 / 910), "95.4%");
  assert.equal(core.percent(910 / 2000), "45.5%");
  assert.equal(core.percent(331 / 2000), "16.6%");
});
