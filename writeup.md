# VUS Triage: an evidence queue that knows when to abstain

**GenomeX — Decoding the Blueprint of Life (Global Innovation League)**
Deadline Dec 26, 2026, 2:00am CT. Educational/research prototype.
**All data in this build is synthetic. Not for clinical use.**

## The problem

A variant of uncertain significance (VUS) is the most common result in clinical
genetics and the least actionable: roughly 86% of missense variants in ClinVar
were classified VUS (976,946 / 1,132,728, accessed August 2023, as reported in
[3]). A VUS must not inform medical management — yet "uncertain" is not one
thing. Some VUS are one functional assay away from Likely pathogenic; some are
evidence-poor across the board; some carry strong evidence pointing both ways.
Treating them as an undifferentiated pile wastes the scarcest resource in the
system: expert curation time.

Worse, the scores people reach for to sort the pile can be quietly dishonest.
Genome-wide calibration of pathogenicity predictors masks gene-by-gene
heterogeneity: in the AJHG 2024 analysis, ~70% of analyzable gene-level
intervals exceeded the maximum incorrect-prediction rate implied by
genome-wide thresholds, and ~22% of VUS sat in such discordant intervals [3].
A single confident-looking number, applied gene-blind, will be wrong in
exactly the places nobody checks.

## What we built

**VUS Triage** is a curation queue, not a classifier. For each variant it:

1. **Assembles ACMG/AMP evidence** across six domains (population,
   computational, functional, inheritance, molecular, phenotype), scored with
   the quantitative point adaptation of the ACMG/AMP framework [1, 2]:
   very strong ±8, strong ±4, moderate ±2, supporting ±1, with the standard
   thresholds (≥10 Pathogenic, 6–9 Likely pathogenic, 0–5 VUS,
   −1…−6 Likely benign, ≤−7 Benign).
2. **Converts points to a posterior** via odds = 350^(points/8) with a 0.10
   prior [2], so the Likely-pathogenic floor (6 points) ≈ 90% and Pathogenic
   (10 points) ≈ 99% — probabilities a curator can reason about, not just labels.
3. **Abstains explicitly.** No directional call when the posterior is in the
   0.10–0.90 VUS band, when evidence spans fewer than 3 domains, when strong
   evidence conflicts in both directions, or when the gene's own calibration
   is poor. Every abstention lists its reasons.
4. **Queues by resolvability.** Priority favors abstaining variants near a
   decision threshold with broad evidence and a missing domain that could
   settle them, and the interface names the cheapest evidence that would cross
   the next threshold ("2 more pathogenic-leaning points") — turning "uncertain"
   into a worklist.

The app is a self-contained static site (no build step, no API keys, no network
calls, works offline). The scoring/calibration core is a dependency-free
JavaScript module with 15 automated tests (`node --test`, all passing).

## Proof, honestly labeled: synthetic benchmark

We did **not** run this on ClinVar, and we claim no real-world performance.
Instead, the floor build validates the machinery on a seeded, reproducible
synthetic benchmark (n = 2,000, seed 20261226; anyone can regenerate identical
numbers with `npm run metrics`). Two of five synthetic genes were given
deliberate calibration offsets to mimic the gene-level heterogeneity in [3].

Measured on that synthetic benchmark:

| Quantity | Value |
|---|---|
| Overall ECE (calibration error) | 0.0344 |
| Brier score | 0.1380 |
| AUROC | 0.8845 |
| Per-gene ECE, well-behaved synthetic genes | 0.0395 – 0.0404 |
| Per-gene ECE, offset synthetic genes (SYN-G4 / SYN-G5) | **0.140 / 0.148** |
| Always-answer accuracy (100% coverage) | 79.1% |
| Abstain on VUS band 0.10–0.90 | 45.5% coverage, **95.4%** accuracy when answered |
| Abstain on 0.01–0.99 | 16.6% coverage, 98.2% accuracy when answered |

Two findings the demo is designed to make visceral:

- **Overall calibration hides gene-level failure.** An ECE of 0.034 looks
  respectable while two genes sit at ~0.14–0.15. That is why the abstain rule
  checks gene-level calibration before allowing any directional call — the
  direct design response to [3].
- **Abstention buys accuracy cheaply.** Refusing the uncertain band raises
  accuracy-when-answered from 79.1% to 95.4% on synthetic data, and the
  refused variants become the queue's worklist rather than silent errors.

### Protocol for real data (specified, not yet run)

Pin a ClinVar release (record date + checksum); labels = pathogenic/likely
pathogenic vs benign/likely benign with a stated review-status filter;
features restricted to evidence available at triage time, with a leakage audit
excluding fields derived from the label itself (predictor scores already baked
into classifications are the known circularity trap); gene-held-out or temporal
split preferred over random; report calibration curve, ECE/Brier, per-gene ECE,
and the coverage–accuracy tradeoff. If calibration is poor on real data, the
honest result is "where calibration fails," and the abstain rule is the product
either way. No clinical-use claim at any stage.

## Ethics

- **Returning uncertain results can harm.** A VUS presented as an answer drives
  anxiety and medical decisions on noise. Abstention, with reasons, is the
  honest output.
- **Reference-data bias.** Population-frequency evidence is only as
  representative as its databases; underrepresented ancestries accumulate more
  VUS and weaker benign evidence. A queue sorted purely by resolvability could
  systematically deprioritize them — a deployment would need explicit
  equity auditing of queue order, not just accuracy.
- **Reclassification is normal.** Evidence accrues; today's VUS is tomorrow's
  Likely benign. The queue is built for re-review, not one-shot verdicts.
- **Scope.** This prioritizes variants for expert curation review. It does not
  classify variants for clinical care, and a VUS must not inform medical
  management.

## Rubric map

- **Scientific Accuracy (30%)** — Real ACMG/AMP framework and its published
  Bayesian point adaptation [1, 2], correct thresholds and posterior anchors,
  calibration (ECE/Brier/reliability diagram) instead of asserted accuracy,
  gene-level miscalibration handled as a first-class abstain trigger [3], and
  synthetic data labeled as synthetic everywhere with no ClinVar claims.
- **Innovation & Creativity (25%)** — The wedge is abstention-as-feature plus a
  resolvability queue: most student entries assert a prediction; this one
  shows when *not* to predict, why, and what evidence would change that.
- **Potential Impact (20%)** — Curation capacity is the bottleneck between a
  VUS pile and reclassified, usable results; a queue that spends expert time
  where one study resolves the variant, and refuses false confidence elsewhere,
  is infrastructure the field actually needs. (Context: AI personalized
  medicine was a YC Summer 2026 Request-for-Startups category; this is the
  curation layer underneath it, not diagnosis.)
- **Research & Execution (15%)** — Working offline app, tested core (15/15),
  seeded reproducible benchmark, specified leakage-audited real-data protocol,
  ethics and limitations sections, references below.
- **Presentation & Communication (10%)** — One story: queue → evidence →
  abstain → calibration proof. Live evidence toggles let judges break the
  score themselves and watch abstention respond.

## Limitations

Synthetic benchmark only — effect sizes will differ on real data; point
strengths are defaults (real curation adjusts strength per criterion and
context, which the core supports via per-item strength overrides but the demo
data doesn't exercise); BA1 is treated as stand-alone benign (−8 points,
no breadth requirement) unless strong evidence conflicts or gene calibration
is poor; queue priority
weights are heuristic and unvalidated against curator behavior; no ancestry
stratification is possible on synthetic data.

## AI disclosure

AI-assisted build (Muse orchestration; code, analysis framing, and writing
AI-assisted, human-reviewed before submission). Public/synthetic data only; no
personal genetic data used or uploaded. Fresh implementation; no code reused
from prior team projects.

## References

1. Richards S, et al. Standards and guidelines for the interpretation of
   sequence variants: a joint consensus recommendation of the American College
   of Medical Genetics and Genomics and the Association for Molecular
   Pathology. *Genetics in Medicine*, 2015. *(Verify volume/pages before submitting.)*
2. Tavtigian SV, et al. Modeling the ACMG/AMP variant classification guidelines
   as a Bayesian classification framework. *Genetics in Medicine*, 2018; and
   subsequent ClinGen SVI calibration recommendations for PP3/BP4
   (*American Journal of Human Genetics*, 2022). *(Verify details before submitting.)*
3. Genome-wide calibration masks gene-by-gene heterogeneity in predictor
   performance (VUS scale ~86% of ClinVar missense, Aug 2023; ~70% of intervals
   exceeding SVI-implied error; ~22% of VUS in discordant intervals).
   *American Journal of Human Genetics*, 2024.
   https://pmc.ncbi.nlm.nih.gov/articles/PMC11393694/
   *(Verify author list/title before submitting.)*
4. Evidence aggregation for evidence-poor ClinVar VUS under the ACMG/AMP point
   framework (~17% of ~6,000 meeting quantitative thresholds). 2026 **preprint**
   — labeled as preprint, not peer-reviewed.
   https://pmc.ncbi.nlm.nih.gov/articles/PMC13004083/
5. ClinVar FTP primer (public data access; variant_summary / VCF GRCh38).
   https://www.ncbi.nlm.nih.gov/clinvar/docs/ftp_primer/
6. GenomeX rules and rubric. https://genomex.devpost.com/rules
