"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const core = require("../src/lib/core.js");
const analysis = require("../src/lib/analysis.js");
const createStore = require("../src/store.js");

const codes = (v) => v.evidence.map((e) => e.code);

function memory(initial) {
  const data = Object.assign({}, initial);
  return { data, getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); } };
}

test("facts: the published numbers come out of the code", () => {
  const f = analysis.facts();
  assert.equal(f.records.length, 2000);
  assert.equal(f.overall.ece.toFixed(4), "0.0344");
  assert.equal(f.overall.brier.toFixed(3), "0.138");
  assert.equal(f.overall.auroc.toFixed(4), "0.8845");
  assert.equal(f.overall.prevalence.toFixed(4), "0.4495");
  assert.deepEqual(f.perGene.map((g) => [g.gene, g.ece.toFixed(4), g.n]), [
    ["SYN-G1", "0.0395", 378], ["SYN-G2", "0.0397", 410], ["SYN-G3", "0.0404", 404],
    ["SYN-G4", "0.1404", 390], ["SYN-G5", "0.1484", 418],
  ]);
  assert.equal(f.overall.bins.filter((b) => !b.n).length, 3);
  assert.equal(Object.keys(core.EVIDENCE_CATALOG).length, 20);
});

test("tradeoff: one row per band edge, matching the tested policies", () => {
  const rows = analysis.tradeoff();
  assert.equal(rows.length, 50);
  const at = (t) => rows.find((r) => r.t === t);
  assert.deepEqual([at(0.1).answered, at(0.1).correct], [910, 868]);
  assert.deepEqual([at(0.3).answered, at(0.3).correct], [1330, 1195]);
  assert.deepEqual([at(0.01).answered, at(0.01).correct], [331, 325]);
  assert.deepEqual([at(0.5).answered, at(0.5).correct], [2000, 1581]);
});

test("reasons are labelled framework or our own rule", () => {
  const r = analysis.judge({ id: "x", gene: "SYN-G4", evidence: [{ code: "PS3" }, { code: "BS2" }] });
  const basis = Object.fromEntries(analysis.reasons(r, "SYN-G4").map((x) => [x.code, x.basis]));
  assert.deepEqual(basis, {
    "posterior-in-vus-band": "framework",
    "insufficient-evidence-breadth": "ours",
    "conflicting-strong-evidence": "ours",
    "gene-calibration-poor": "ours",
  });
});

test("report: all 16 queue cases, each refusal with reasons and a next step", () => {
  const store = createStore({ storage: null });
  const rows = analysis.report(store);
  assert.equal(rows.length, 16);
  assert.equal(rows.filter((r) => r.decision === "refused").length, 10);
  for (const row of rows) {
    assert.ok(row.next.length > 0, row.id + " next step");
    if (row.decision === "refused") assert.ok(row.reasons.length > 0, row.id + " reasons");
    else assert.equal(row.reasons.length, 0);
  }
  const q3 = rows.find((r) => r.id === "SYN-Q03");
  assert.equal(q3.decision, "refused");
  assert.match(q3.next, /No evidence card/);
});

test("an evidence edit reaches the report and every export format", () => {
  const store = createStore({ storage: null });
  store.toggle("SYN-Q04", "BS2");
  const rows = analysis.report(store);
  const q4 = rows.find((r) => r.id === "SYN-Q04");
  assert.equal(q4.decision, "leans pathogenic");
  assert.equal(q4.edited, true);
  for (const out of [analysis.toCSV(rows), analysis.toJSON(rows), analysis.toText(rows)]) {
    assert.match(out, /SYN-Q04/);
    assert.ok(out.includes(analysis.FOOTER), "footer");
  }
  assert.equal(JSON.parse(analysis.toJSON(rows)).cases.length, 16);
  const csv = analysis.toCSV(rows).trim().split("\r\n");
  assert.equal(csv.length, 18); // header, 16 cases, footer
});

test("store: edits persist and reload, and reset clears them", () => {
  const storage = memory();
  const a = createStore({ storage });
  a.toggle("SYN-Q02", "PP3");
  a.setGene("SYN-Q02", "SYN-G5");
  a.setBand(0.3);
  a.setCase("SYN-Q02");
  const b = createStore({ storage });
  assert.deepEqual(codes(b.caseOf("SYN-Q02")), ["PS3", "PM2", "PP3"]);
  assert.equal(b.caseOf("SYN-Q02").gene, "SYN-G5");
  assert.equal(b.get().band, 0.3);
  assert.equal(b.get().caseId, "SYN-Q02");
  b.reset();
  assert.deepEqual(codes(createStore({ storage }).caseOf("SYN-Q02")), ["PS3", "PM2"]);
});

test("store: swapping an exclusive card reports what it replaced", () => {
  const store = createStore({ storage: null });
  assert.deepEqual(store.toggle("SYN-Q04", "BS1"), ["PM2"]);
  assert.ok(!codes(store.caseOf("SYN-Q04")).includes("PM2"));
});

test("store: damaged or hostile saved data falls back to the seed", () => {
  for (const bad of ["not json", "null", "[]", '{"v":1,"cases":{"SYN-Q04":{"codes":"PS3"}}}',
    '{"v":1,"caseId":"<img>","band":9,"calGene":"x","cases":{"NOPE":{},"SYN-Q04":{"gene":"G9","codes":["ZZZ","PS3","PS3","BS3"]}}}']) {
    const store = createStore({ storage: memory({ "vus-triage:v1": bad }) });
    assert.equal(store.get().caseId, "SYN-Q04", bad);
    assert.equal(store.get().band, 0.1, bad);
    assert.equal(store.get().calGene, "all", bad);
    assert.equal(store.caseOf("SYN-Q04").gene, "SYN-G1", bad);
    analysis.report(store); // must not throw
  }
});

test("store: a storage that throws is ignored", () => {
  const store = createStore({ storage: { getItem() { throw new Error("blocked"); }, setItem() { throw new Error("full"); } } });
  store.toggle("SYN-Q02", "PP3");
  assert.equal(codes(store.caseOf("SYN-Q02")).length, 3);
});

test("store: a held session (the tour) is not saved and is restored", () => {
  const storage = memory();
  const store = createStore({ storage });
  store.toggle("SYN-Q02", "PP3");
  const before = store.hold();
  store.reset();
  store.toggle("SYN-Q02", "BS2");
  assert.deepEqual(codes(createStore({ storage }).caseOf("SYN-Q02")), ["PS3", "PM2", "PP3"]);
  store.release(before);
  assert.deepEqual(codes(store.caseOf("SYN-Q02")), ["PS3", "PM2", "PP3"]);
});

test("tour path: Q02 refused, opens on PP3, slams shut on BS2", () => {
  const store = createStore({ storage: null });
  const status = () => analysis.judge(store.caseOf("SYN-Q02")).status;
  assert.equal(status(), "abstain");
  store.toggle("SYN-Q02", "PP3");
  assert.equal(status(), "pathogenic");
  store.toggle("SYN-Q02", "BS2");
  assert.equal(status(), "abstain");
  assert.ok(analysis.judge(store.caseOf("SYN-Q02")).conflict);
});
