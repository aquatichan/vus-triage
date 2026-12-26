/*
 * Scores the public ClinGen Evidence Repository with the app's point system.
 * ClinGen curated content is CC0 1.0: https://www.clinicalgenome.org/docs/terms-of-use/
 *
 * Get the data (about 34 MB, slow server):
 *   curl -o data/erepo-all.tsv 'https://erepo.clinicalgenome.org/evrepo/api/classifications/all?format=tabbed'
 * Then: node scripts/score-erepo.js
 *
 * SELECTION AND SCORING RULE, written before any scoring was run (2026-12-25):
 * - Every record that is not retracted, has one of the five assertions, and has at least one "met" code.
 *   No sampling.
 * - Each met code counts at its stated strength (Supporting 1, Moderate 2, Strong 4, Very Strong 8,
 *   benign codes negative), or the default strength of its prefix. BA1, or any code marked Stand Alone,
 *   is harmless on its own.
 * - 6 or more: likely harmful. -1 or less: likely harmless. 0 to 5: not sure.
 * - No other app rule is applied (no breadth, conflict or per-gene rule).
 */
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const core = require("../src/lib/core.js");

const file = process.argv[2] || path.join(__dirname, "..", "data", "erepo-all.tsv");
const raw = fs.readFileSync(file);
const lines = raw.toString("utf8").split("\n").filter(Boolean);
const head = lines[0].split("\t");
const col = (name) => head.indexOf(name);
const [A, MET, RETRACTED] = [col("Assertion"), col("Applied Evidence Codes (Met)"), col("Retracted")];

const GROUP = { "Pathogenic": "harmful", "Likely Pathogenic": "harmful", "Uncertain Significance": "uncertain", "Likely Benign": "harmless", "Benign": "harmless" };
const STRENGTH = { supporting: 1, moderate: 2, strong: 4, "very strong": 8 };
const DEFAULT = { PVS: 8, PS: 4, PM: 2, PP: 1, BS: 4, BP: 1 };

// Points for the met codes, or null when a code stands alone as benign.
function score(codes) {
  let points = 0;
  for (const text of codes) {
    const m = /^(PVS|PS|PM|PP|BA|BS|BP)\d(?:_(.+))?$/.exec(text);
    if (!m) throw new Error("Unreadable code: " + text);
    const [, prefix, strength] = m;
    if (prefix === "BA" || /stand alone/i.test(strength || "")) return null;
    const size = strength ? STRENGTH[strength.toLowerCase()] : DEFAULT[prefix];
    if (!size) throw new Error("Unknown strength: " + text);
    points += prefix[0] === "B" ? -size : size;
  }
  return points;
}

function call(codes) {
  const points = score(codes);
  if (points === null) return "harmless";
  const category = core.classifyPoints(points);
  return /pathogenic/i.test(category) ? "harmful" : /benign/i.test(category) ? "harmless" : "uncertain";
}

const table = {};
for (const g of ["harmful", "uncertain", "harmless"]) table[g] = { harmful: 0, uncertain: 0, harmless: 0 };
const excluded = { retracted: 0, noAssertion: 0, noCodes: 0 };
let included = 0;
const split = { atMinusOne: 0, onlyBP4: 0 }; // uncertain to experts, harmless to the points
for (const line of lines.slice(1)) {
  const row = line.split("\t");
  if (row[RETRACTED].trim() === "true") { excluded.retracted += 1; continue; }
  const expert = GROUP[row[A].trim()];
  if (!expert) { excluded.noAssertion += 1; continue; }
  const codes = row[MET].split(",").map((c) => c.trim()).filter(Boolean);
  if (!codes.length) { excluded.noCodes += 1; continue; }
  const said = call(codes);
  table[expert][said] += 1;
  if (expert === "uncertain" && said === "harmless" && score(codes) === -1) {
    split.atMinusOne += 1;
    if (codes.join() === "BP4") split.onlyBP4 += 1;
  }
  included += 1;
}

// Checks on how much the agreement depends on choices, for the write-up.
const inApp = (c) => Object.prototype.hasOwnProperty.call(core.EVIDENCE_CATALOG, c.split("_")[0]);
const limits = { useOtherCodes: 0, defaultStrengthUncertainToHarmful: 0, appCodeRecords: 0, fullRulesRefused: 0 };
for (const line of lines.slice(1)) {
  const row = line.split("\t");
  if (row[RETRACTED].trim() === "true") continue;
  const expert = GROUP[row[A].trim()];
  const codes = row[MET].split(",").map((c) => c.trim()).filter(Boolean);
  if (!expert || !codes.length) continue;
  if (expert === "uncertain" && call(codes.map((c) => c.split("_")[0])) === "harmful") limits.defaultStrengthUncertainToHarmful += 1;
  if (!codes.every(inApp)) { limits.useOtherCodes += 1; continue; }
  limits.appCodeRecords += 1;
  const evidence = codes.map((text) => {
    const [code, strength] = text.split("_");
    const s = (strength || "").toLowerCase();
    return s && s !== "stand alone" ? { code, strength: s === "very strong" ? "veryStrong" : s } : { code };
  });
  if (core.evaluateVariant({ id: "erepo", gene: "erepo", evidence }).abstain) limits.fullRulesRefused += 1;
}

const result = {
  accessed: "2026-12-25",
  sha256: crypto.createHash("sha256").update(raw).digest("hex"),
  records: lines.length - 1,
  included, excluded,
  split,
  limits,
  table, // table[what experts said][what the point system says]
};
const out = "/* Written by scripts/score-erepo.js. Real, public ClinGen expert-panel data (CC0). Not synthetic. */\n" +
  "(function (global) {\n  var R = " + JSON.stringify(result) + ";\n" +
  "  if (typeof module !== \"undefined\" && module.exports) module.exports = R;\n  global.VUSErepo = R;\n" +
  "})(typeof window !== \"undefined\" ? window : globalThis);\n";
fs.writeFileSync(path.join(__dirname, "..", "src", "lib", "erepo-results.js"), out);
console.log(JSON.stringify(result, null, 2));
