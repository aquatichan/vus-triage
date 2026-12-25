# VUS Triage — GenomeX floor build

An evidence queue for variants of uncertain significance (VUS) that shows its
ACMG/AMP evidence, converts it to a calibrated-style posterior, and
**abstains explicitly** when the evidence is insufficient, conflicting, or the
gene's own calibration is poor.

**Deadline context:** GenomeX (Global Innovation League), Dec 26, 2026 2:00am CT.
This is the submission-ready *floor*: a working, tested, self-contained app plus
writeup. It is not submitted anywhere by this build.

## Exact-state claims (what is true right now)

- **All data is synthetic.** The 16 queue variants are hand-written illustrative
  examples; the calibration benchmark (n = 2,000) is generated locally by a
  seeded PRNG (`seed 20261226`) in `src/core.js`. No ClinVar records were
  fetched, no real variants or patients are represented, and **no number here
  is a ClinVar or real-world performance result.**
- Measured on that synthetic benchmark (reproduce: `npm run metrics`):
  - Overall ECE **0.0344**, Brier **0.1380**, AUROC **0.8845**, prevalence 44.95%.
  - Per-gene ECE: SYN-G1 0.0395, SYN-G2 0.0397, SYN-G3 0.0404,
    **SYN-G4 0.1404, SYN-G5 0.1484** — the two deliberately offset synthetic
    genes. Overall ECE masks them; that masking is the point of the demo.
  - Coverage–accuracy: always-answer **79.1%** accurate at 100% coverage;
    abstaining on the 0.10–0.90 VUS band answers 45.5% of variants at
    **95.4%** accuracy-when-answered; abstaining on 0.01–0.99 answers 16.6%
    at 98.2%.
- The abstain rule, point scoring, posterior conversion, queue priority,
  calibration metrics, and coverage–accuracy tradeoff are implemented in
  `src/core.js` and covered by **15 passing tests** (`node --test`).
- The app is static HTML/CSS/JS: no build step, no API keys, no network calls,
  works offline from `file://` or any static host.

## Not for clinical use

This is an educational/research prototype. It prioritizes variants for expert
curation review; it does not classify variants for clinical care, and a VUS
must not inform medical management. Nothing here is medical advice.

## Run it

```sh
# Option A: just open the file
open index.html            # or double-click it

# Option B: any static server
python3 -m http.server 8000   # then http://localhost:8000

# Tests and metrics (Node >= 18, no dependencies to install)
node --test
npm run metrics
```

## Layout

| File | What |
|---|---|
| `index.html` | Page structure and copy (queue, calibration, coverage, ethics) |
| `styles.css` | Styling, no framework |
| `src/core.js` | Testable core: ACMG point scoring, posterior, abstain rule, queue priority, synthetic benchmark generator, calibration/coverage metrics. Browser + Node, zero dependencies |
| `src/app.js` | UI wiring: synthetic queue data, evidence toggles, canvas reliability diagram |
| `test/core.test.js` | 15 `node:test` tests, including seed-pinned calibration claims |
| `writeup.md` | Submission writeup mapped to the GenomeX rubric, with references |

## How the core works

- Evidence codes scored per the quantitative ACMG/AMP point adaptation
  (very strong ±8, strong ±4, moderate ±2, supporting ±1; thresholds:
  ≥10 Pathogenic, 6–9 Likely pathogenic, 0–5 VUS, −1…−6 Likely benign, ≤−7 Benign).
- Posterior: odds = 350^(points/8), prior 0.10 (6 points ≈ 90%, 10 ≈ 99%).
- **Abstain** (no directional call) if any of: posterior in [0.10, 0.90];
  evidence spans < 3 of 6 domains; strong evidence conflicts both ways;
  gene calibration flagged poor.
- Queue priority favors abstaining variants near a threshold with broad
  evidence and a missing domain that could resolve them; the UI names the
  cheapest evidence that would cross the next threshold.

## AI disclosure

Built with AI assistance (Muse, orchestrating; code, analysis framing, and
writing AI-assisted and human-reviewed before any submission). Concept and
rubric mapping per the team's GenomeX evidence pack. No personal genetic data
was used or uploaded anywhere; all data is synthetic and generated locally.
Fresh implementation — no code reused from prior team projects.

## Remaining work before submission (not done here)

1. Optional ceiling: run the leakage-audited protocol in `writeup.md` on a
   pinned public ClinVar subset and replace/extend the synthetic benchmark —
   only claim real-data numbers if actually fetched and run, with release
   version recorded.
2. Verify full bibliographic details for references (flagged in writeup).
3. Deploy to a static host / record demo if desired; submit on Devpost
   (Aaron's yes required — nothing here submits, signs up, or messages anyone).
