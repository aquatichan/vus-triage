# VUS Triage

VUS Triage answers only 45.5% of variants — and is 95.4% accurate when it does, because it abstains instead of guessing. Synthetic data, not clinical.

In full: it answers 910 of 2,000 synthetic variants (45.5% coverage) at 95.4% accuracy-when-answered, against 79.1% when forced to answer all 2,000.

That test measures only the 10% to 90% probability cut-off, on made-up records whose answers come from
the same formula as the score. It does not test the tool's evidence rules.

**GenomeX: Decoding the Blueprint of Life.** Educational research prototype. Not for clinical use.

## The problem

A variant of uncertain significance (VUS) is a genetic change that the evidence cannot yet place as
pathogenic or benign. About 86% of missense variants in ClinVar were uncertain as of August 2023
(976,946 of 1,132,728) [5]. A VUS should not be used to inform medical management [1, 5].

"Uncertain" is not one thing. Some variants are one study from a call, some have almost no evidence,
and some have strong evidence pointing both ways. A score alone invites a guess in all three.

A good average can also hide bad genes. Tejura and colleagues evaluated REVEL and BayesDel gene by
gene across 3,668 disease-relevant genes. About 10% of score intervals had enough control variants to
analyze, and about 70% of those exceeded the maximum incorrect-prediction rate implied by the
genome-wide ClinGen calibration. About 22% of ClinVar missense VUS in the analyzed genes fell in such
intervals: 100,629 variants for REVEL and 71,928 for BayesDel. They concluded that gene-specific
calibration is needed in many cases [5].

## What the tool does

It is a curation queue, not a classifier. For each case it:

1. Scores evidence with a 20-code subset of the ACMG/AMP criteria [1], in points [3].
2. Converts points to a probability: odds = 350^(points/8), prior 0.10 [2, 3].
3. Refuses to call when a gate rule fires, and states which.
4. Says what would change the answer, by trying every evidence item.
5. Writes the decision, the reasons and the next step into a report that downloads or prints.

## Method

**Points.** Supporting 1, moderate 2, strong 4, very strong 8, benign evidence negative. Thresholds:
10 or more pathogenic, 6 to 9 likely pathogenic, 0 to 5 uncertain, −1 to −6 likely benign, −7 or
less benign. The Uncertain probability band is 0.10 to 0.90. All follow the point system [2, 3].

**Independence.** Evidence items are treated as independent, as in the published Bayesian reading [2].
Real criteria can count related evidence twice.

**Computational evidence.** PP3 and BP4 are fixed at supporting strength. ClinGen calibrated 13
missense predictors so that a score interval earns a specific strength [4]. This prototype does not
use those thresholds, or any predictor.

**The gate.**

| Rule | Source |
|---|---|
| No call for 0 to +5 points | Framework band [3] |
| No call with fewer than 3 of 6 evidence domains (BA1 exempt) | Our rule, unvalidated |
| No call when 4 or more points pull each way | Our rule, unvalidated |
| No call when the gene's calibration error is over 0.10 | Our rule, unvalidated |

The queue's priority weights are also ours. Abstaining is the reject option: coverage is given up to
lower the error among answered cases [8, 9].

**Synthetic benchmark.** 2,000 records from a seeded generator (mulberry32, seed 20261226), five
synthetic genes. The true odds carry a per-gene offset that is planted by design: SYN-G4 +1.6 points,
SYN-G5 −1.6, SYN-G2 +0.3, SYN-G3 −0.3.

**Calibration error.** Expected calibration error is the bin-count-weighted mean absolute gap between
predicted probability and observed frequency [6]; Guo and colleagues used reliability diagrams to
show miscalibration in neural networks [7]. We use 10 equal-width bins over the probability of pathogenicity. Three bins are
empty, because point totals are whole numbers, and contribute nothing.

## Results (synthetic data)

| Probability band refused | Answered | Coverage | Accuracy when answered |
|---|---|---|---|
| none (always answer) | 2,000 | 100% | 79.1% |
| 0.30 to 0.70 | 1,330 | 66.5% | 89.8% |
| 0.10 to 0.90 | 910 | 45.5% | 95.4% |
| 0.01 to 0.99 | 331 | 16.6% | 98.2% |

The 0.10 to 0.90 band was chosen because it is the Uncertain band [3], not because it is
cost-optimal. An optimal reject rule needs known costs and true probabilities [8].

| Metric | Value |
|---|---|
| ECE overall | 0.0344 |
| Brier score | 0.138 |
| AUROC | 0.8845 |
| Share truly pathogenic | 0.4495 |
| ECE SYN-G1, G2, G3 | 0.0395, 0.0397, 0.0404 |
| ECE SYN-G4, G5 | 0.1404, 0.1484 |

The overall 0.0344 hides two genes over the limit. Those errors were planted, so this shows the check
working. It is not a discovery about any real gene.

## What these numbers do not show

- **Not real-world accuracy.** Labels were drawn from the same formula the score uses, plus noise and
  the planted offsets, so overall calibration is good by construction.
- **Not the whole gate.** Benchmark records carry no evidence cards. Only the probability band is
  benchmarked; the breadth, conflict and gene rules are unit-tested.
- **Band and point rule differ at two values.** The band answers 0 points and refuses +6; the queue
  does the reverse. Under the queue's rule: 838 of 878 correct (95.4%), 43.9% coverage.
- **The 16 queue cases are not a test set.** They are hand-written illustrations.
- **Refusing is not free.** 1,090 of 2,000 still need a person.

## Real-data protocol (specified, not run)

1. Pin one ClinVar release and record its date and checksum.
2. Audit leakage: remove variants and predictors whose labels or training data overlap the evidence.
3. Hold out whole genes, and separately hold out by time.
4. Report coverage, accuracy when answered and per-gene calibration with counts before changing any
   threshold.

## Ethics

A VUS presented as an answer can drive worry and decisions built on noise. Population-frequency
evidence is only as representative as its databases, so under-represented ancestries collect more
uncertain results, and a queue sorted by resolvability could push them further back. A real
deployment would need to audit queue order for that.

## Related tools

Tools that already do parts of this: the [ClinGen Pathogenicity Calculator](https://doi.org/10.1186/s13073-016-0391-z)
turns evidence codes into a classification, and [AlphaMissense](https://doi.org/10.1126/science.adg7492) leaves a middle group
unlabelled instead of calling every variant. Abstaining is not new either [8, 9]. What we built is a
teaching interface that shows why it will not answer and what would change that.

## References

1. Richards S, Aziz N, Bale S, Bick D, Das S, Gastier-Foster J, Grody WW, Hegde M, Lyon E, Spector E, Voelkerding K, Rehm HL; ACMG Laboratory Quality Assurance Committee. Standards and guidelines for the interpretation of sequence variants: a joint consensus recommendation of the American College of Medical Genetics and Genomics and the Association for Molecular Pathology. Genetics in Medicine. 2015;17(5):405–424. doi:10.1038/gim.2015.30. PMID: 25741868.
2. Tavtigian SV, Greenblatt MS, Harrison SM, Nussbaum RL, Prabhu SA, Boucher KM, Biesecker LG; ClinGen Sequence Variant Interpretation Working Group. Modeling the ACMG/AMP variant classification guidelines as a Bayesian classification framework. Genetics in Medicine. 2018;20(9):1054–1060. doi:10.1038/gim.2017.210. PMID: 29300386.
3. Tavtigian SV, Harrison SM, Boucher KM, Biesecker LG. Fitting a naturally scaled point system to the ACMG/AMP variant classification guidelines. Human Mutation. 2020;41(10):1734–1737. doi:10.1002/humu.24088. PMID: 32720330.
4. Pejaver V, Byrne AB, Feng BJ, Pagel KA, Mooney SD, Karchin R, O'Donnell-Luria A, Harrison SM, Tavtigian SV, Greenblatt MS, Biesecker LG, Radivojac P, Brenner SE; ClinGen Sequence Variant Interpretation Working Group. Calibration of computational tools for missense variant pathogenicity classification and ClinGen recommendations for PP3/BP4 criteria. American Journal of Human Genetics. 2022;109(12):2163–2177. doi:10.1016/j.ajhg.2022.10.013. PMID: 36413997.
5. Tejura M, Fayer S, McEwen AE, Flynn J, Starita LM, Fowler DM. Calibration of variant effect predictors on genome-wide data masks heterogeneous performance across genes. American Journal of Human Genetics. 2024;111(9):2031–2043. doi:10.1016/j.ajhg.2024.07.018. PMID: 39173626.
6. Naeini MP, Cooper GF, Hauskrecht M. Obtaining well calibrated probabilities using Bayesian binning. Proceedings of the 29th AAAI Conference on Artificial Intelligence. 2015:2901–2907. doi:10.1609/aaai.v29i1.9602.
7. Guo C, Pleiss G, Sun Y, Weinberger KQ. On calibration of modern neural networks. Proceedings of the 34th International Conference on Machine Learning (PMLR 70). 2017:1321–1330.
8. Chow CK. On optimum recognition error and reject tradeoff. IEEE Transactions on Information Theory. 1970;16(1):41–46. doi:10.1109/TIT.1970.1054406.
9. El-Yaniv R, Wiener Y. On the foundations of noise-free selective classification. Journal of Machine Learning Research. 2010;11:1605–1641.

## Resources

- ClinVar FTP primer: <https://www.ncbi.nlm.nih.gov/clinvar/docs/ftp_primer/>
- GenomeX rules: <https://genomex.devpost.com/rules>

## AI disclosure

Built with AI assistance for planning, code, tests, design and drafting text: Muse for the first
build, Claude for the rebuild. An AI-generated concept image was used as a visual reference for the
helix; it is not included. The app runs no AI model. The cases and benchmark are synthetic.

## Real-data consistency check

We added up the codes in 14,076 public ClinGen expert-panel reviews (CC0, accessed
December 25, 2026) with the app's point values, under a rule written into the scoring script before we
ran it. Counting every direction the point score gave, 10,016 of 10,441 (95.9%) matched the experts,
and it said "not sure" on 3,635 (25.8%). Where both picked a side, they matched 10,016 of 10,020; that
leaves out 421 where only the score picked a side and 67 where only the experts did.

This is arithmetic agreement, not independent proof, and it is points only, not the whole tool. The
experts chose each code's strength: with default strengths instead, expert-uncertain reviews called
harmful rise from 17 to 869. 4,315 reviews use codes outside the app's 20-code subset. On the 9,761
that do not, the app's full rules would say "not sure" on 60.9%.
The 404 reviews it called harmless that experts left uncertain mostly rest on one weak clue. Curated content from the Clinical Genome Resource (www.clinicalgenome.org), CC0 1.0, accessed December 25, 2026.
