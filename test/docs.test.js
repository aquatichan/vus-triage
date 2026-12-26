"use strict";
// The written deliverables must agree with the code and with each other.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const REFS = require("../src/lib/refs.js");
const analysis = require("../src/lib/analysis.js");
const core = require("../src/lib/core.js");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const DOCS = ["writeup.md", "README.md", "docs/devpost.md"];
const ANCHOR = "VUS Triage answers only 45.5% of variants — and is 95.4% accurate when it does, because it abstains instead of guessing. Synthetic data, not clinical.";

test("the same nine references appear, numbered, in every document", () => {
  assert.equal(REFS.length, 9);
  for (const file of DOCS) {
    const text = read(file);
    for (const ref of REFS) assert.ok(text.includes(ref.n + ". " + ref.text), file + " reference " + ref.n);
  }
});

test("every [n] resolves to the list", () => {
  for (const file of DOCS.concat("docs/demo-script.md")) {
    for (const match of read(file).matchAll(/\[(\d+(?:, ?\d+)*)\](?!\()/g)) {
      for (const n of match[1].split(",").map(Number)) assert.ok(n >= 1 && n <= REFS.length, file + " cites [" + n + "]");
    }
  }
});

test("no placeholder asks anyone to verify a reference, and the preprint is absent", () => {
  for (const file of DOCS) {
    assert.doesNotMatch(read(file), /verify/i, file);
    assert.doesNotMatch(read(file), /10\.64898|medRxiv/i, file);
  }
});

test("95.4% never appears without its coverage or denominator", () => {
  const files = DOCS.concat("docs/demo-script.md", "src/pages/coverage.js", "src/pages/method.js", "src/components/tour.js");
  for (const file of files) {
    for (const block of read(file).split(/\n\s*\n|\n(?=\|)|\n(?=\s*[[{])/)) {
      if (block.includes("95.4%")) assert.match(block, /45\.5%|43\.9%|\b910\b|\b878\b/, file + ": " + block.trim().slice(0, 80));
    }
  }
});

test("headline numbers in the documents match the code", () => {
  const [always, , band] = analysis.facts().policies;
  const full = "910 of 2,000 synthetic variants (" + core.percent(band.coverage) + " coverage) at " +
    core.percent(band.accuracyWhenAnswered) + " accuracy-when-answered";
  const devpost = read("docs/devpost.md").replace(/\s+/g, " ");
  assert.ok(devpost.includes("answers " + band.answered + " (" + core.percent(band.coverage) + ") and gets " +
    core.percent(band.accuracyWhenAnswered) + " of those right"), "devpost numbers");
  assert.ok(devpost.includes(core.percent(always.accuracyWhenAnswered)), "devpost baseline");
  for (const file of ["writeup.md", "README.md"]) {
    const text = read(file).replace(/\s+/g, " ");
    assert.ok(text.includes(ANCHOR), file + " anchor sentence");
    assert.ok(text.includes(full), file + " full form");
    assert.ok(text.includes(core.percent(always.accuracyWhenAnswered)), file + " baseline");
  }
  assert.ok(read("docs/demo-script.md").replace(/\s+/g, " ").includes(ANCHOR), "video first line");
});
