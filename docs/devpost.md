# Devpost draft

Paste each section into the matching Devpost field.

---

## Project title

VUS Triage: it refuses instead of guessing

## Tagline

Many genetic tests come back "we don't know". This tool says "not sure" and shows what evidence would settle it, instead of guessing.

## Project description

Many genetic tests come back "we don't know". This tool says "not sure" and shows what evidence would
settle it, instead of guessing.

The technical name for that answer is a variant of uncertain significance (VUS): a change in a gene
that there is not yet enough evidence to call harmful or harmless. It should not be used to inform
medical management [1, 5]. VUS Triage is a learning prototype.

On 2,000 made-up test cases it answers 910 (45.5%) and gets 95.4% of those right, compared with 79.1%
when forced to answer all of them. The practice cases are made up, and one page checks the scoring
against public expert reviews. Not for clinical use.

That test measures only the 10% to 90% probability cut-off, on made-up records whose answers come from
the same formula as the score. It does not test the tool's evidence rules.

### Scientific accuracy

- Points 1, 2, 4 and 8, a 0.10 prior, odds of 350 and a 0 to +5 uncertain range match the published
  point system [2, 3]. Departures are listed on the Method page: BA1 scored as -8, a 20-code subset,
  and three rules of our own that are untested.
- Real-data consistency check: we added up the codes in 14,076 public ClinGen expert-panel reviews (CC0, accessed
  December 25, 2026) with the app's point values, under a rule written into the scoring script before we
  ran it. Counting every direction the point score gave, 10,016 of 10,441 (95.9%) matched the experts,
  and it said "not sure" on 3,635 (25.8%). Where both picked a side, they matched 10,016 of 10,020; that
  leaves out 421 where only the score picked a side and 67 where only the experts did.
- This is arithmetic agreement, not independent proof, and it is points only, not the whole tool. The
  experts chose each code's strength: with default strengths instead, expert-uncertain reviews called
  harmful rise from 17 to 869. 4,315 reviews use codes outside the app's 20-code subset. On the 9,761
  that do not, the app's full rules would say "not sure" on 60.9%.
- It called 404 variants likely harmless that experts left uncertain, because one weak clue is enough in
  the point system: 322 scored exactly -1, 224 of them on a single computer prediction.
- The made-up test treats 0 points as harmless (135 of the 910 answers), which the point system calls
  uncertain. Deciding by points instead gives 838 of 878 (95.4%), answering 43.9%.

### Innovation

The refusal is the interface. You add or remove evidence on a balance, and when the tool will not
answer it says whether the reason is the published range or one of our own rules, and what would
change it. It also checks calibration gene by gene: 0.0344 average miss overall, but 0.1404 and 0.1484
in two synthetic genes where we planted errors. That check uses the generator's own answers, about 400
per gene, far more than most real genes have.

Tools that already do parts of this: the [ClinGen Pathogenicity Calculator](https://doi.org/10.1186/s13073-016-0391-z)
turns evidence codes into a classification, and [AlphaMissense](https://doi.org/10.1126/science.adg7492) leaves a middle group
unlabelled instead of calling every variant. Abstaining is not new either [8, 9]. What we built is a
teaching interface that shows why it will not answer and what would change that.

### Impact

About 86% of ClinVar missense variants were uncertain as of August 2023 [5]. Real predictors can look
calibrated genome-wide and still be off in individual genes [5]. A bare "uncertain" does not tell a
student or a new reviewer what is missing; this does. We have not tested it with users.

### Research and execution

Static HTML, CSS and JavaScript with no dependencies, 44 automated tests, a reproducible seeded
benchmark, and a script that recomputes the ClinGen numbers. Abstention follows the reject option [8]
read as coverage against risk [9]; calibration is measured as expected calibration error [6, 7].

### Presentation

A guided tour walks the demo with captions. Every page says whether its data is synthetic or real.

### What this does not show

No real-world accuracy and nothing for patient care. The synthetic labels come from the same formula
as the score. Next: the real-data protocol on the Method page, on a pinned ClinVar release with whole
genes held out.

Curated content from the Clinical Genome Resource (www.clinicalgenome.org), CC0 1.0, accessed December 25, 2026.

## Built with

JavaScript, HTML, CSS, SVG, Node.js test runner. No frameworks, no build step, no network calls in the app.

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

Typefaces: Archivo and IBM Plex Mono, SIL Open Font License.

## AI disclosure

AI assistants were used for planning, code, tests, design and drafting text, including Muse and
Claude. An AI-generated concept image was used as a visual reference for the helix; it is not
included. The app runs no AI model. The sixteen cases and the benchmark are synthetic; the consistency check uses public ClinGen data.

## Project link

https://github.com/aquatichan/vus-triage

Download the repository and open `index.html` in a browser. No install or build.
