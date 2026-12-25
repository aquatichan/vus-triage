/* VUS Triage UI — all data synthetic, generated/defined locally. No network calls. */
(function () {
  "use strict";
  var core = window.VUSTriage;

  // Illustrative SYNTHETIC queue. Gene labels SYN-G4/SYN-G5 are the deliberately
  // miscalibrated synthetic genes from the benchmark (see core.js), so variants in
  // them carry geneCalibration:"poor" and must abstain.
  var QUEUE = [
    { id: "SYN-Q01", gene: "SYN-G1", evidence: [{ code: "PM2" }, { code: "PP3" }, { code: "PP1" }, { code: "PP4" }] },
    { id: "SYN-Q02", gene: "SYN-G2", evidence: [{ code: "PS3" }, { code: "PM2" }] },
    { id: "SYN-Q03", gene: "SYN-G4", geneCalibration: "poor", evidence: [{ code: "PVS1" }, { code: "PM2" }, { code: "PP3" }] },
    { id: "SYN-Q04", gene: "SYN-G1", evidence: [{ code: "PS3" }, { code: "BS1" }, { code: "PP3" }, { code: "PM2" }] },
    { id: "SYN-Q05", gene: "SYN-G3", evidence: [{ code: "BS1" }, { code: "BP4" }, { code: "BS3" }] },
    { id: "SYN-Q06", gene: "SYN-G1", evidence: [{ code: "PVS1" }, { code: "PM2" }, { code: "PP3" }] },
    { id: "SYN-Q07", gene: "SYN-G2", evidence: [{ code: "PM1" }, { code: "PP3" }] },
    { id: "SYN-Q08", gene: "SYN-G5", geneCalibration: "poor", evidence: [{ code: "BS1" }, { code: "BP4" }, { code: "BS4" }] },
    { id: "SYN-Q09", gene: "SYN-G3", evidence: [{ code: "PM2" }, { code: "BP4" }, { code: "PP4" }] },
    { id: "SYN-Q10", gene: "SYN-G1", evidence: [{ code: "BA1" }] },
    { id: "SYN-Q11", gene: "SYN-G2", evidence: [{ code: "PS2" }, { code: "PM2" }, { code: "PP3" }, { code: "PP4" }] },
    { id: "SYN-Q12", gene: "SYN-G3", evidence: [{ code: "PM5" }, { code: "PP3" }, { code: "BP4" }] },
    { id: "SYN-Q13", gene: "SYN-G1", evidence: [{ code: "BS3" }, { code: "BP4" }, { code: "PP1" }] },
    { id: "SYN-Q14", gene: "SYN-G2", evidence: [{ code: "PP3" }] },
    { id: "SYN-Q15", gene: "SYN-G3", evidence: [{ code: "PM2" }, { code: "PM1" }, { code: "PP3" }, { code: "BS3" }] },
    { id: "SYN-Q16", gene: "SYN-G1", evidence: [{ code: "BS2" }, { code: "BP4" }, { code: "BS1" }] },
  ];
  // Working copies so evidence toggles don't mutate the seed data.
  var working = QUEUE.map(function (v) {
    return { id: v.id, gene: v.gene, geneCalibration: v.geneCalibration, evidence: v.evidence.map(function (e) { return { code: e.code }; }) };
  });

  var benchmark = core.generateSyntheticBenchmark({ n: 2000, seed: 20261226 });
  var metrics = core.calibrationMetrics(benchmark);
  var coverage = core.coverageAccuracy(benchmark);
  var perGene = core.perGeneCalibration(benchmark);

  function pct(x, digits) { return (100 * x).toFixed(digits == null ? 1 : digits) + "%"; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  // Headline stats
  var vusBand = coverage[2];
  document.getElementById("headline-stats").innerHTML =
    '<div class="stat"><b>' + pct(vusBand.accuracyWhenAnswered) + '</b><span>accuracy when answered, abstaining on the VUS band (synthetic)</span></div>' +
    '<div class="stat"><b>' + pct(coverage[0].accuracyWhenAnswered) + '</b><span>accuracy if forced to always answer (synthetic)</span></div>' +
    '<div class="stat"><b>' + metrics.ece.toFixed(3) + '</b><span>overall calibration error (ECE) — which hides per-gene error up to ' +
      Math.max.apply(null, perGene.map(function (g) { return g.ece; })).toFixed(3) + ' (synthetic)</span></div>';

  // Queue table + detail
  var selectedId = null;
  var filter = "all";
  var tbody = document.querySelector("#queue-table tbody");
  var detail = document.getElementById("detail");

  var REASON_TEXT = {
    "posterior-in-vus-band": "Posterior inside the 0.10–0.90 VUS band",
    "insufficient-evidence-breadth": "Evidence spans fewer than 3 domains",
    "conflicting-strong-evidence": "Strong evidence conflicts in both directions",
    "gene-calibration-poor": "This gene's calibration is poor — genome-wide scores can't be trusted here",
  };

  function callPill(r) {
    if (r.abstain) return '<span class="pill abstain">ABSTAIN</span>';
    return r.directionalCall === "pathogenic-leaning"
      ? '<span class="pill path">pathogenic-leaning</span>'
      : '<span class="pill benign">benign-leaning</span>';
  }

  function renderQueue() {
    var rows = core.sortQueue(working).filter(function (r) {
      if (filter === "abstain") return r.abstain;
      if (filter === "directional") return !r.abstain;
      if (filter === "conflict") return r.conflict;
      return true;
    });
    tbody.innerHTML = rows.map(function (r) {
      return '<tr data-id="' + esc(r.id) + '"' + (r.id === selectedId ? ' class="selected"' : "") + ">" +
        "<td>" + r.priority.toFixed(2) + "</td>" +
        "<td><strong>" + esc(r.id) + "</strong><br><small>" + esc(r.gene) + "</small></td>" +
        "<td>" + (r.points > 0 ? "+" : "") + r.points + "</td>" +
        "<td>" + esc(r.category) + "</td>" +
        "<td>" + pct(r.posterior) + "</td>" +
        "<td>" + callPill(r) + "</td></tr>";
    }).join("") || '<tr><td colspan="6">No variants match this filter.</td></tr>';
    Array.prototype.forEach.call(tbody.querySelectorAll("tr[data-id]"), function (tr) {
      tr.addEventListener("click", function () { selectedId = tr.getAttribute("data-id"); renderQueue(); renderDetail(); });
    });
  }

  function renderDetail() {
    var variant = working.filter(function (v) { return v.id === selectedId; })[0];
    if (!variant) { detail.innerHTML = "<h3>Select a variant</h3><p>Evidence, abstention reasons, and the cheapest resolving study appear here.</p>"; return; }
    var r = core.evaluateVariant(variant);
    var active = {};
    variant.evidence.forEach(function (e) { active[e.code] = true; });
    var toggles = Object.keys(core.EVIDENCE_CATALOG).map(function (code) {
      var entry = core.EVIDENCE_CATALOG[code];
      return '<button data-code="' + code + '" class="' + (active[code] ? "on" : "") + '" title="' + esc(entry.label) + '">' +
        code + " (" + (core.pointsFor(code) > 0 ? "+" : "") + core.pointsFor(code) + ")</button>";
    }).join("");
    var items = r.items.map(function (i) {
      return "<li><strong>" + i.code + "</strong> " + (i.points > 0 ? "+" : "") + i.points +
        " · " + esc(i.domain) + " — " + esc(i.label) + "</li>";
    }).join("");
    detail.innerHTML =
      "<h3>" + esc(r.id) + " · " + esc(r.gene) + (variant.geneCalibration === "poor" ? ' <span class="flag">(poor gene calibration)</span>' : "") + "</h3>" +
      "<p>" + callPill(r) + " <strong>" + esc(r.category) + "</strong> · " + (r.points > 0 ? "+" : "") + r.points +
      " points · posterior " + pct(r.posterior) + " · evidence in " + r.domainCount + "/6 domains</p>" +
      '<div class="gauge" aria-hidden="true"><i style="left:' + (100 * r.posterior) + '%"></i></div>' +
      (r.abstain
        ? '<p class="reasons"><strong>Why it abstains:</strong></p><ul>' +
          r.abstainReasons.map(function (x) { return "<li>" + esc(REASON_TEXT[x] || x) + "</li>"; }).join("") + "</ul>"
        : "<p>Directional call allowed: posterior outside the VUS band, evidence broad, no conflict, gene calibration acceptable.</p>") +
      (r.nextBestEvidence
        ? "<p><strong>Cheapest resolving evidence:</strong> " + r.nextBestEvidence.pointsNeeded +
          " more " + r.nextBestEvidence.direction + "-leaning point(s) crosses the next threshold. Missing domains: " +
          (r.missingDomains.join(", ") || "none") + ".</p>"
        : "") +
      "<h4>Evidence</h4><ul>" + (items || "<li>None yet — that's why it abstains.</li>") + "</ul>" +
      "<h4>Toggle evidence (live what-if)</h4><div class=\"evidence-toggle\">" + toggles + "</div>" +
      "<p><small>Synthetic illustrative variant. Toggling is a teaching what-if, not a classification.</small></p>";
    Array.prototype.forEach.call(detail.querySelectorAll(".evidence-toggle button"), function (btn) {
      btn.addEventListener("click", function () {
        var code = btn.getAttribute("data-code");
        var idx = variant.evidence.findIndex(function (e) { return e.code === code; });
        if (idx >= 0) variant.evidence.splice(idx, 1); else variant.evidence.push({ code: code });
        renderQueue(); renderDetail();
      });
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll(".filters button"), function (btn) {
    btn.addEventListener("click", function () {
      filter = btn.getAttribute("data-filter");
      Array.prototype.forEach.call(document.querySelectorAll(".filters button"), function (b) { b.classList.remove("active"); });
      btn.classList.add("active");
      renderQueue();
    });
  });

  // Calibration chart (canvas, no dependencies)
  function drawCalibration() {
    var canvas = document.getElementById("calibration-chart");
    var ctx = canvas.getContext("2d");
    var W = canvas.width, H = canvas.height, pad = 48;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "#2a3560"; ctx.fillStyle = "#9aa7c7"; ctx.font = "12px system-ui";
    for (var g = 0; g <= 10; g++) {
      var x = pad + (W - 2 * pad) * g / 10, y = H - pad - (H - 2 * pad) * g / 10;
      ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, H - pad); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke();
      ctx.fillText((g / 10).toFixed(1), x - 8, H - pad + 18);
      ctx.fillText((g / 10).toFixed(1), pad - 30, y + 4);
    }
    // Perfect-calibration diagonal
    ctx.strokeStyle = "#5eead4"; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.moveTo(pad, H - pad); ctx.lineTo(W - pad, pad); ctx.stroke();
    ctx.setLineDash([]);
    // Bins
    metrics.bins.forEach(function (bin) {
      if (!bin.n) return;
      var bx = pad + (W - 2 * pad) * bin.meanProb;
      var by = H - pad - (H - 2 * pad) * bin.observed;
      var radius = 4 + Math.sqrt(bin.n) / 2;
      ctx.fillStyle = "rgba(251,191,36,.85)";
      ctx.beginPath(); ctx.arc(bx, by, radius, 0, Math.PI * 2); ctx.fill();
    });
    ctx.fillStyle = "#e8ecf8";
    ctx.fillText("mean predicted probability →", W / 2 - 80, H - 8);
    ctx.save(); ctx.translate(14, H / 2 + 70); ctx.rotate(-Math.PI / 2);
    ctx.fillText("observed fraction pathogenic-leaning →", 0, 0); ctx.restore();
  }

  document.getElementById("calibration-metrics").innerHTML =
    "<table><tbody>" +
    "<tr><th>Benchmark</th><td>Synthetic, n=" + metrics.n + ", seed 20261226</td></tr>" +
    "<tr><th>ECE (calibration error)</th><td>" + metrics.ece.toFixed(4) + "</td></tr>" +
    "<tr><th>Brier score</th><td>" + metrics.brier.toFixed(4) + "</td></tr>" +
    "<tr><th>AUROC</th><td>" + metrics.auroc.toFixed(4) + "</td></tr>" +
    "<tr><th>Prevalence (synthetic)</th><td>" + pct(metrics.prevalence) + "</td></tr>" +
    "</tbody></table><p><small>These numbers validate the machinery on simulated data. " +
    "They are not ClinVar results and must not be quoted as real-world performance.</small></p>";

  document.getElementById("per-gene").innerHTML =
    "<table><thead><tr><th>Gene (synthetic)</th><th>n</th><th>ECE</th><th>Verdict</th></tr></thead><tbody>" +
    perGene.map(function (g) {
      var poor = g.ece > 0.1;
      return "<tr><td>" + esc(g.gene) + "</td><td>" + g.n + "</td><td>" + g.ece.toFixed(4) + "</td><td>" +
        (poor ? '<span class="flag">poor — queue abstains</span>' : "acceptable") + "</td></tr>";
    }).join("") + "</tbody></table>";

  document.getElementById("coverage-table").innerHTML =
    "<table><thead><tr><th>Policy</th><th>Coverage</th><th>Answered</th><th>Accuracy when answered</th></tr></thead><tbody>" +
    coverage.map(function (row) {
      return "<tr><td>" + esc(row.name) + "</td><td>" + pct(row.coverage) + "</td><td>" + row.answered +
        " / " + metrics.n + "</td><td><strong>" + pct(row.accuracyWhenAnswered) + "</strong></td></tr>";
    }).join("") + "</tbody></table><p><small>Synthetic benchmark, seed 20261226. Reproduce with <code>npm run metrics</code>.</small></p>";

  selectedId = core.sortQueue(working)[0].id;
  renderQueue();
  renderDetail();
  drawCalibration();
})();
