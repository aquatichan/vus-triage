/*
 * VUS Triage — evidence-queue / calibration core.
 *
 * Educational/research prototype. NOT for clinical use.
 * All bundled variants and the calibration benchmark are SYNTHETIC.
 * No ClinVar (or any real patient/variant) data is used in this floor build.
 *
 * Works in the browser (window.VUSTriage) and in Node (module.exports),
 * with no build step and no dependencies.
 */
(function (global) {
  "use strict";

  // ---- ACMG/AMP point framework (Tavtigian et al. quantitative adaptation) ----
  // Pathogenic: very strong +8, strong +4, moderate +2, supporting +1.
  // Benign evidence carries negative points of the corresponding magnitude.
  var STRENGTH_POINTS = {
    veryStrong: 8,
    strong: 4,
    moderate: 2,
    supporting: 1,
  };

  // Evidence catalogue: code -> {label, domain, defaultStrength, direction}
  // direction: +1 pathogenic-leaning, -1 benign-leaning.
  // Strength can be overridden per-variant (ACMG allows strength adjustment),
  // which is why evaluateVariant accepts an explicit strength per item.
  var EVIDENCE_CATALOG = {
    PVS1: { label: "Null variant in a gene where loss-of-function is an established mechanism", domain: "molecular", strength: "veryStrong", direction: 1 },
    PS1: { label: "Same amino-acid change as an established pathogenic variant", domain: "molecular", strength: "strong", direction: 1 },
    PS2: { label: "Confirmed de novo occurrence", domain: "inheritance", strength: "strong", direction: 1 },
    PS3: { label: "Well-established functional studies show a damaging effect", domain: "functional", strength: "strong", direction: 1 },
    PS4: { label: "Significantly increased prevalence in affected individuals vs controls", domain: "population", strength: "strong", direction: 1 },
    PM1: { label: "Located in a mutational hot spot / critical functional domain", domain: "molecular", strength: "moderate", direction: 1 },
    PM2: { label: "Absent / extremely low frequency in population databases", domain: "population", strength: "moderate", direction: 1 },
    PM5: { label: "Novel missense at a residue with a different pathogenic missense change", domain: "molecular", strength: "moderate", direction: 1 },
    PM6: { label: "Assumed de novo, without confirmation of parentage", domain: "inheritance", strength: "moderate", direction: 1 },
    PP1: { label: "Cosegregation with disease in multiple affected family members", domain: "inheritance", strength: "supporting", direction: 1 },
    PP3: { label: "Computational evidence supports a deleterious effect", domain: "computational", strength: "supporting", direction: 1 },
    PP4: { label: "Phenotype / family history highly specific for the gene", domain: "phenotype", strength: "supporting", direction: 1 },
    BA1: { label: "Allele frequency >5% in a major population database (stand-alone benign)", domain: "population", strength: "veryStrong", direction: -1 },
    BS1: { label: "Allele frequency greater than expected for the disorder", domain: "population", strength: "strong", direction: -1 },
    BS2: { label: "Observed in a healthy adult where full penetrance would be expected", domain: "phenotype", strength: "strong", direction: -1 },
    BS3: { label: "Well-established functional studies show no damaging effect", domain: "functional", strength: "strong", direction: -1 },
    BS4: { label: "Lack of segregation in affected family members", domain: "inheritance", strength: "strong", direction: -1 },
    BP1: { label: "Missense in a gene where only truncating variants cause disease", domain: "molecular", strength: "supporting", direction: -1 },
    BP4: { label: "Computational evidence suggests no impact", domain: "computational", strength: "supporting", direction: -1 },
    BP7: { label: "Synonymous variant with no predicted splicing impact", domain: "computational", strength: "supporting", direction: -1 },
  };

  var DOMAINS = ["population", "computational", "functional", "inheritance", "molecular", "phenotype"];

  function pointsFor(code, strengthOverride) {
    var entry = EVIDENCE_CATALOG[code];
    if (!entry) throw new Error("Unknown evidence code: " + code);
    var strength = strengthOverride || entry.strength;
    if (!(strength in STRENGTH_POINTS)) throw new Error("Unknown strength: " + strength);
    // BA1 is stand-alone benign in ACMG/AMP; in the point adaptation it is
    // scored at the very-strong benign magnitude (-8) and flagged separately.
    return entry.direction * STRENGTH_POINTS[strength];
  }

  // Tavtigian point thresholds.
  function classifyPoints(points) {
    if (points >= 10) return "Pathogenic";
    if (points >= 6) return "Likely pathogenic";
    if (points >= 0) return "VUS";
    if (points >= -6) return "Likely benign";
    return "Benign";
  }

  // Posterior probability of pathogenicity from points.
  // OddsPath = 350^(points/8) (very-strong LR = 350), prior default 0.10,
  // following the Tavtigian et al. Bayesian adaptation of ACMG/AMP.
  function posteriorFromPoints(points, prior) {
    var p0 = prior == null ? 0.1 : prior;
    if (!(p0 > 0 && p0 < 1)) throw new Error("prior must be in (0,1)");
    var odds = Math.pow(350, points / 8);
    return (odds * p0) / ((odds - 1) * p0 + 1);
  }

  /*
   * Evaluate one variant's evidence list.
   * variant: { id, gene, evidence: [{code, strength?}], geneCalibration?: "ok"|"poor"|"unknown" }
   *
   * Returns points, category, posterior, completeness, conflict flags,
   * an explicit abstain decision with reasons, and a curation-queue priority.
   *
   * Abstain = the tool refuses a directional (pathogenic-leaning /
   * benign-leaning) call. It abstains when ANY of:
   *  - posterior in [0.10, 0.90]  (the VUS band under the point thresholds)
   *  - evidence spans < 3 domains (insufficient evidence breadth)
   *  - strong evidence conflicts in both directions
   *  - the gene's calibration is flagged "poor" (genome-wide calibration can
   *    mask gene-by-gene miscalibration — AJHG 2024; see writeup)
   */
  function evaluateVariant(variant, opts) {
    opts = opts || {};
    var prior = opts.prior == null ? 0.1 : opts.prior;
    // One entry per evidence code: ACMG criteria are applied once each.
    // Duplicate codes in the input must not double-count points.
    var seenCodes = {};
    var evidence = (variant.evidence || []).filter(function (item) {
      if (seenCodes[item.code]) return false;
      seenCodes[item.code] = true;
      return true;
    });
    var points = 0;
    var posPoints = 0;
    var negPoints = 0;
    var domainsSeen = {};
    var items = evidence.map(function (item) {
      var entry = EVIDENCE_CATALOG[item.code];
      if (!entry) throw new Error("Unknown evidence code: " + item.code);
      var pts = pointsFor(item.code, item.strength);
      points += pts;
      if (pts > 0) posPoints += pts; else negPoints += pts;
      domainsSeen[entry.domain] = true;
      return {
        code: item.code,
        label: entry.label,
        domain: entry.domain,
        strength: item.strength || entry.strength,
        points: pts,
      };
    });

    var domainCount = Object.keys(domainsSeen).length;
    var completeness = domainCount / DOMAINS.length;
    var missingDomains = DOMAINS.filter(function (d) { return !domainsSeen[d]; });
    var posterior = posteriorFromPoints(points, prior);
    var category = classifyPoints(points);
    var conflict = posPoints >= 4 && negPoints <= -4;

    var reasons = [];
    // At the default 0.10 prior the point categories ARE the band:
    // 0..5 points = VUS. (6 points gives posterior 0.8999, a hair under
    // 0.90; abstaining there would contradict the Likely-pathogenic floor.)
    var inVusBand = prior === 0.1
      ? points >= 0 && points <= 5
      : posterior >= 0.1 && posterior <= 0.9;
    if (inVusBand) reasons.push("posterior-in-vus-band");
    // BA1 is a stand-alone benign criterion in ACMG/AMP: it does not need
    // breadth support. Conflict / poor gene calibration still abstain below.
    var hasBA1 = items.some(function (i) { return i.code === "BA1"; });
    if (domainCount < 3 && !hasBA1) reasons.push("insufficient-evidence-breadth");
    if (conflict) reasons.push("conflicting-strong-evidence");
    if (variant.geneCalibration === "poor") reasons.push("gene-calibration-poor");
    var abstain = reasons.length > 0;

    var directionalCall = abstain
      ? null
      : points >= 6
        ? "pathogenic-leaning"
        : "benign-leaning";

    // Curation priority (0..1): variants closest to a decision threshold,
    // with enough evidence that one more study could resolve them, go first.
    // Distance to nearest threshold (6 pts LP, -1 pt LB) in points.
    var distToThreshold = Math.min(Math.abs(points - 6), Math.abs(points - -1));
    var closeness = Math.max(0, 1 - distToThreshold / 8);
    var actionability = missingDomains.length > 0 ? 1 : 0.4;
    var priority = abstain
      ? closeness * (0.4 + 0.6 * completeness) * actionability
      : closeness * 0.25; // already-directional variants sink in the queue
    if (conflict) priority = Math.min(1, priority + 0.15);

    // Cheapest single evidence item that would cross a threshold, if any.
    var nextBestEvidence = null;
    if (abstain && points >= 0 && points <= 5) {
      var gapUp = 6 - points; // points needed to reach Likely pathogenic
      var gapDown = points - -1; // points to shed to reach Likely benign
      nextBestEvidence = gapUp <= gapDown
        ? { direction: "pathogenic", pointsNeeded: gapUp }
        : { direction: "benign", pointsNeeded: gapDown };
    }

    return {
      id: variant.id,
      gene: variant.gene,
      items: items,
      points: points,
      posPoints: posPoints,
      negPoints: negPoints,
      category: category,
      posterior: posterior,
      domainCount: domainCount,
      completeness: completeness,
      missingDomains: missingDomains,
      conflict: conflict,
      abstain: abstain,
      abstainReasons: reasons,
      directionalCall: directionalCall,
      priority: priority,
      nextBestEvidence: nextBestEvidence,
    };
  }

  // ---- Evidence coherence and gate search ----
  // A variant is one type (null, missense or synonymous), and some criteria are
  // opposite readings of the same observation. These cannot sit on the scale
  // together. Scoring is unchanged; callers use this to swap or reject cards.
  var VARIANT_TYPE = { PVS1: "null", PS1: "missense", PM5: "missense", BP1: "missense", BP7: "synonymous" };
  var EXCLUSIVE_PAIRS = [
    ["PP3", "BP4"], ["PS3", "BS3"], ["PP1", "BS4"], ["PM2", "BA1"], ["PM2", "BS1"],
    ["BA1", "BS1"], ["PS2", "PM6"], ["PS1", "PM5"], ["PVS1", "PP3"],
  ];

  // Codes already in `evidence` that cannot coexist with `code`.
  function excludedBy(code, evidence) {
    return (evidence || [])
      .map(function (item) { return item.code; })
      .filter(function (other) {
        if (other === code) return false;
        if (VARIANT_TYPE[code] && VARIANT_TYPE[other] && VARIANT_TYPE[code] !== VARIANT_TYPE[other]) return true;
        return EXCLUSIVE_PAIRS.some(function (pair) {
          return pair.indexOf(code) >= 0 && pair.indexOf(other) >= 0;
        });
      });
  }

  // Single cards that would turn an abstention into a call, smallest first.
  function resolvingEvidence(variant, opts) {
    if (!evaluateVariant(variant, opts).abstain) return [];
    var have = (variant.evidence || []).map(function (e) { return e.code; });
    return Object.keys(EVIDENCE_CATALOG)
      .filter(function (code) {
        if (have.indexOf(code) >= 0 || excludedBy(code, variant.evidence).length) return false;
        var next = {
          id: variant.id, gene: variant.gene, geneCalibration: variant.geneCalibration,
          evidence: (variant.evidence || []).concat([{ code: code }]),
        };
        return !evaluateVariant(next, opts).abstain;
      })
      .sort(function (a, b) { return Math.abs(pointsFor(a)) - Math.abs(pointsFor(b)); });
  }

  // Single cards already on the scale whose removal would turn refusal into a call.
  function resolvingRemovals(variant, opts) {
    if (!evaluateVariant(variant, opts).abstain) return [];
    return (variant.evidence || [])
      .map(function (e) { return e.code; })
      .filter(function (code) {
        var next = {
          id: variant.id, gene: variant.gene, geneCalibration: variant.geneCalibration,
          evidence: variant.evidence.filter(function (e) { return e.code !== code; }),
        };
        return !evaluateVariant(next, opts).abstain;
      });
  }

  function sortQueue(variants, opts) {
    return variants
      .map(function (v) { return evaluateVariant(v, opts); })
      .sort(function (a, b) { return b.priority - a.priority; });
  }

  // ---- Deterministic PRNG (mulberry32) so the synthetic benchmark is reproducible ----
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gaussian(rng) {
    // Box–Muller
    var u = Math.max(rng(), 1e-12);
    var v = rng();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  /*
   * SYNTHETIC benchmark generator — clearly labeled, not real data.
   *
   * Each synthetic variant gets an evidence-point total drawn from a mixture
   * (mostly VUS-range, mirroring that most curated missense variants sit in
   * uncertainty), a per-"gene" calibration offset (some synthetic genes are
   * systematically miscalibrated, to demonstrate why the abstain rule checks
   * gene-level calibration), a true probability = posterior(points + offset),
   * and a Bernoulli label. The model only sees posterior(points).
   *
   * This tests the calibration machinery and the abstention tradeoff.
   * It says NOTHING about performance on ClinVar or any real dataset.
   */
  function generateSyntheticBenchmark(opts) {
    opts = opts || {};
    var n = opts.n == null ? 2000 : opts.n;
    var seed = opts.seed == null ? 20261226 : opts.seed;
    var rng = mulberry32(seed);
    var geneOffsets = { "SYN-G1": 0, "SYN-G2": 0.3, "SYN-G3": -0.3, "SYN-G4": 1.6, "SYN-G5": -1.6 };
    var genes = Object.keys(geneOffsets);
    var records = [];
    for (var i = 0; i < n; i++) {
      var gene = genes[Math.floor(rng() * genes.length)];
      // Mixture: 60% VUS-range points, 20% pathogenic-leaning, 20% benign-leaning.
      var r = rng();
      var points;
      if (r < 0.6) points = Math.round(2.5 + gaussian(rng) * 2.2);
      else if (r < 0.8) points = Math.round(8 + gaussian(rng) * 2.5);
      else points = Math.round(-4 + gaussian(rng) * 2.5);
      points = Math.max(-12, Math.min(16, points));
      var modelProb = posteriorFromPoints(points);
      var trueProb = posteriorFromPoints(points + geneOffsets[gene] + gaussian(rng) * 0.6);
      var label = rng() < trueProb ? 1 : 0;
      records.push({
        id: "SYN-" + String(i + 1).padStart(4, "0"),
        gene: gene,
        geneOffset: geneOffsets[gene],
        points: points,
        modelProb: modelProb,
        label: label,
        synthetic: true,
      });
    }
    return records;
  }

  // ---- Calibration / discrimination metrics over {modelProb, label} records ----
  function calibrationMetrics(records, opts) {
    opts = opts || {};
    var binCount = opts.bins == null ? 10 : opts.bins;
    if (!records.length) throw new Error("no records");
    var bins = [];
    for (var b = 0; b < binCount; b++) {
      bins.push({ lo: b / binCount, hi: (b + 1) / binCount, n: 0, probSum: 0, labelSum: 0 });
    }
    var brier = 0;
    var logLoss = 0;
    records.forEach(function (rec) {
      var p = Math.min(1 - 1e-12, Math.max(1e-12, rec.modelProb));
      var idx = Math.min(binCount - 1, Math.floor(p * binCount));
      bins[idx].n += 1;
      bins[idx].probSum += p;
      bins[idx].labelSum += rec.label;
      brier += Math.pow(p - rec.label, 2);
      logLoss += -(rec.label * Math.log(p) + (1 - rec.label) * Math.log(1 - p));
    });
    var ece = 0;
    var binSummary = bins.map(function (bin) {
      var meanProb = bin.n ? bin.probSum / bin.n : null;
      var observed = bin.n ? bin.labelSum / bin.n : null;
      if (bin.n) ece += (bin.n / records.length) * Math.abs(meanProb - observed);
      return { lo: bin.lo, hi: bin.hi, n: bin.n, meanProb: meanProb, observed: observed };
    });

    // AUROC via rank statistic (ties count 0.5).
    var pos = records.filter(function (r) { return r.label === 1; });
    var neg = records.filter(function (r) { return r.label === 0; });
    var wins = 0;
    pos.forEach(function (p) {
      neg.forEach(function (q) {
        if (p.modelProb > q.modelProb) wins += 1;
        else if (p.modelProb === q.modelProb) wins += 0.5;
      });
    });
    var auroc = pos.length && neg.length ? wins / (pos.length * neg.length) : null;

    return {
      n: records.length,
      prevalence: pos.length / records.length,
      bins: binSummary,
      ece: ece,
      brier: brier / records.length,
      logLoss: logLoss / records.length,
      auroc: auroc,
    };
  }

  /*
   * Coverage–accuracy tradeoff under abstention.
   * Answer only when modelProb <= lo (benign-leaning) or >= hi (pathogenic-leaning);
   * abstain in between. Accuracy is measured on answered records only.
   */
  function coverageAccuracy(records, bands) {
    bands = bands || [
      { lo: 0.5, hi: 0.5, name: "always answer (0.50 threshold)" },
      { lo: 0.3, hi: 0.7, name: "abstain 0.30–0.70" },
      { lo: 0.1, hi: 0.9, name: "abstain 0.10–0.90 (VUS band)" },
      { lo: 0.01, hi: 0.99, name: "abstain 0.01–0.99" },
    ];
    return bands.map(function (band) {
      var row = tally(records, function (rec) { return bandCall(rec, band); });
      row.name = band.name;
      row.lo = band.lo;
      row.hi = band.hi;
      return row;
    });
  }

  // 1 = pathogenic-leaning, 0 = benign-leaning, null = refused.
  function bandCall(rec, band) {
    if (band.skipGenes && band.skipGenes.indexOf(rec.gene) >= 0) return null;
    if (band.lo === 0.5 && band.hi === 0.5) return rec.modelProb >= 0.5 ? 1 : 0;
    if (band.hi > 0.5 && rec.modelProb >= band.hi) return 1;
    if (band.lo < 0.5 && rec.modelProb <= band.lo) return 0;
    return null;
  }

  function tally(records, callFor) {
    var answered = 0;
    var correct = 0;
    records.forEach(function (rec) {
      var call = callFor(rec);
      if (call === null) return;
      answered += 1;
      if (call === rec.label) correct += 1;
    });
    return {
      coverage: answered / records.length,
      answered: answered,
      correct: correct,
      accuracyWhenAnswered: answered ? correct / answered : null,
    };
  }

  // The queue decides on points (>=6 or <=-1), which differs from the 0.10/0.90
  // probability band at exactly 0 and 6 points. Reported so neither is implied.
  function pointRuleAccuracy(records) {
    return tally(records, function (rec) {
      return rec.points >= 6 ? 1 : rec.points <= -1 ? 0 : null;
    });
  }

  // Half-up to one decimal. toFixed alone turns 79.05 into "79.0".
  function percent(x) {
    return (Math.round(x * 1000 + 1e-9) / 10).toFixed(1) + "%";
  }

  // Per-gene calibration: flags synthetic genes whose ECE is much worse than overall.
  function perGeneCalibration(records) {
    var byGene = {};
    records.forEach(function (rec) {
      (byGene[rec.gene] = byGene[rec.gene] || []).push(rec);
    });
    return Object.keys(byGene).sort().map(function (gene) {
      var m = calibrationMetrics(byGene[gene]);
      return { gene: gene, n: m.n, ece: m.ece, brier: m.brier, prevalence: m.prevalence };
    });
  }

  // Project rule, not ACMG: a gene whose ECE exceeds this is not trusted.
  var GENE_ECE_LIMIT = 0.1;
  function poorGenes(records) {
    return perGeneCalibration(records)
      .filter(function (g) { return g.ece > GENE_ECE_LIMIT; })
      .map(function (g) { return g.gene; });
  }

  var api = {
    STRENGTH_POINTS: STRENGTH_POINTS,
    EVIDENCE_CATALOG: EVIDENCE_CATALOG,
    DOMAINS: DOMAINS,
    pointsFor: pointsFor,
    classifyPoints: classifyPoints,
    posteriorFromPoints: posteriorFromPoints,
    evaluateVariant: evaluateVariant,
    sortQueue: sortQueue,
    excludedBy: excludedBy,
    resolvingEvidence: resolvingEvidence,
    resolvingRemovals: resolvingRemovals,
    mulberry32: mulberry32,
    generateSyntheticBenchmark: generateSyntheticBenchmark,
    calibrationMetrics: calibrationMetrics,
    coverageAccuracy: coverageAccuracy,
    bandCall: bandCall,
    pointRuleAccuracy: pointRuleAccuracy,
    GENE_ECE_LIMIT: GENE_ECE_LIMIT,
    percent: percent,
    poorGenes: poorGenes,
    perGeneCalibration: perGeneCalibration,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.VUSTriage = api;
})(typeof window !== "undefined" ? window : globalThis);
