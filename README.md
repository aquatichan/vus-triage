# VUS Triage

VUS Triage answers only 45.5% of variants — and is 95.4% accurate when it does, because it abstains instead of guessing. Synthetic data, not clinical.

In full: it answers 910 of 2,000 synthetic variants (45.5% coverage) at 95.4% accuracy-when-answered, against 79.1% when forced to answer all 2,000.

That test measures only the 10% to 90% probability cut-off, on made-up records whose answers come from
the same formula as the score. It does not test the tool's evidence rules.

An educational prototype. It does not classify variants for care, and a variant of uncertain
significance (VUS) should not be used to inform medical management [1, 5].

![Start page: the clues on one case, ending in not sure](docs/screenshots/after-polish/mission-1440.png)

## Run it

Live: https://vus-triage.vercel.app

Or run it locally. Open `index.html` in a browser. No install, no build, no network, no API keys.

```sh
open index.html
npm test          # all tests, Node 18 or newer, no dependencies
npm run metrics   # prints every benchmark number
```

It also deploys as-is to any static host.

## Eight pages

| Route | Page | What you do there |
|---|---|---|
| `#/` | Start | Step through cases; press a helix rung to remove that evidence |
| `#/queue` | All cases | 16 synthetic cases split by the gate; sort, open one |
| `#/case/SYN-Q04` | One case | Drag or press 20 evidence weights onto a balance; change the gene |
| `#/calibration` | Gene check | Reliability diagram with bin counts; per-gene error |
| `#/coverage` | Not sure | Move the abstain band; coverage against accuracy |
| `#/method` | Method | Rules, limits ledger, references; re-run the benchmark in the browser |
| `#/export` | Report | Every decision with reasons; download CSV, JSON, text, or print |
| `#/real` | Real data | The point system compared with public ClinGen expert reviews |

Keys 1 to 8 jump between pages. Arrows drive the main control on each. **Guided tour** walks the
two-minute demo with captions and then gives your session back.

The **Real data** page (key 8) compares the point system with 14,076 public ClinGen expert-panel
reviews (Curated content from the Clinical Genome Resource (www.clinicalgenome.org), CC0 1.0, accessed December 25, 2026.)
To recompute it, download the file named at the top of `scripts/score-erepo.js`, then run
`node scripts/score-erepo.js`.

## Architecture

```mermaid
flowchart LR
  subgraph lib["src/lib (no DOM, tested)"]
    core["core.js<br/>points, probability, gate, benchmark, metrics"]
    queue["queue.js<br/>16 synthetic cases"]
    analysis["analysis.js<br/>verdicts, next step, report, exports"]
  end
  store["src/store.js<br/>one shared state, saved in localStorage"]
  main["src/main.js<br/>hash router, keys"]
  pages["src/pages/*<br/>one module per page"]
  parts["src/components/*<br/>helix, scale, tray, gate, tour"]

  core --> analysis
  queue --> analysis
  queue --> store
  analysis --> pages
  store <--> pages
  main --> pages
  parts --> pages
```

An evidence edit goes to the store; every page reads the store, so the Queue, Coverage and Report
pages show the change and it survives a reload. Scripts are plain (not ES modules) so that opening
the file directly works.

## Results (synthetic benchmark, n = 2,000, seed 20261226)

| Quantity | Value |
|---|---|
| Answer everything | 1,581 of 2,000 correct, 79.1% |
| Refuse probabilities between 0.10 and 0.90 | 868 of 910 correct, 95.4%, answering 45.5% |
| Calibration error (ECE, 10 bins), overall | 0.0344 |
| ECE, SYN-G4 and SYN-G5 (planted errors) | 0.1404 and 0.1484 |
| Brier score, AUROC | 0.138, 0.8845 |

## Limits

- **Synthetic cases and benchmark.** No patients or genomes. One separate panel uses public ClinGen expert reviews.
- **Calibration is good by construction.** Labels came from the same points-to-probability formula the
  score uses, plus noise and two planted gene offsets. This tests the machinery, not biology.
- **The benchmark tests only the probability band** [3]. The breadth, conflict and gene rules are this
  project's own, unit-tested and unvalidated.
- **Band and point rule differ at 0 and +6 points.** Under the queue's point rule: 838 of 878 correct,
  95.4%, answering 43.9%.
- **A 20-code subset** of the ACMG/AMP criteria, at default strengths. PP3 and BP4 are fixed
  supporting defaults, not the calibrated thresholds of [4].
- **Evidence is treated as independent** [2]; related criteria can double-count.
- **Ancestry bias** in population databases cannot be measured here.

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

## AI disclosure

Built with AI assistance for planning, code, tests, design and drafting text. The first build was
orchestrated with Muse; the rebuild, added tests and current drafts were done with Claude (Claude
Code). An AI-generated concept image was used as a visual reference for the helix; it is not
included. The app runs no AI model and makes no network calls.

## Credits

Typefaces: Archivo and IBM Plex Mono, SIL Open Font License (`assets/fonts/`). Design notes:
[docs/INSPIRATION.md](docs/INSPIRATION.md). Method and longer discussion: [writeup.md](writeup.md).
