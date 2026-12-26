# Devpost draft

Paste each section into the matching Devpost field.

---

## Project title

Is there enough evidence to call this variant? VUS Triage

## Tagline

Many genetic tests come back "we don't know". This tool says "not sure" and shows what evidence would settle it, instead of guessing.

## Project description

**Status:** a working learning prototype with made-up practice cases and one check against public expert reviews. **Not for clinical use.**

**Try it:** https://vus-triage.vercel.app
**Code:** https://github.com/aquatichan/vus-triage

## Inspiration

Many genetic tests come back "we don't know". The technical name is a variant of uncertain significance (VUS): a change in a gene that there is not yet enough evidence to call harmful or harmless. A VUS should not be used to inform medical management [1, 5].

About 86% of missense variants in ClinVar, a large public database, were uncertain as of August 2023 (976,946 of 1,132,728) [5].

Computer scores can help, but a good average can hide weak spots. Tejura and colleagues checked two widely used predictors gene by gene across 3,668 disease-related genes. Only about 10% of score ranges had enough known examples to test, and about 70% of those made more wrong calls than the genome-wide calibration allows for [5].

Our user is a student, or a new variant reviewer, looking at one variant with a handful of clues. Their question is: **is there enough here to call this one, and if not, what is missing?** A bare "uncertain" does not answer the second half.

## What it does

VUS Triage adds up clues on a balance and either gives a direction or says "not sure". When it says "not sure", it names the reason and what would change the answer. Here is what you can click.

1. **Start.** Step through cases drawn as a double helix, one rung per clue. Press a rung to take that clue away and watch the answer react. **Guided tour** walks the demo with captions.
2. **All cases.** 16 made-up cases. It answers 6 and passes 10 to a person.
3. **One case.** Open Q02. It shows a 90.0% chance of being harmful and still says "not sure", because there are only two kinds of clue and our rule asks for three. Add "Predicted damaging": it reaches 94.9% and answers likely harmful. Now add "Seen in healthy adult": it drops to 50.0% and stops again, because strong clues disagree.
4. **Gene check.** The average gap between predicted and observed is 0.0344 across all cases, but 0.1404 and 0.1484 in two made-up genes where we planted errors. The tool refuses to call variants in genes over the limit.
5. **Not sure.** Move the range where the tool declines to answer, and see accuracy go up as it answers fewer cases.
6. **Method** and **Report.** Read the rules and limits, rerun the test in your browser, and download every decision with its reasons as CSV, JSON or text, or print it.
7. **Real data.** See how our point scoring compares with 14,076 public expert reviews.

## How we built it

**The scoring.** We use a 20-clue subset of the ACMG/AMP criteria, the standard checklist for reading gene variants [1]. Each clue is worth 1, 2, 4 or 8 points, toward harmful or harmless. Points become a probability with a 0.10 starting chance and very-strong odds of 350, following the published point system [2, 3]. A score from 0 to +5 counts as uncertain [3].

**Our extra reasons to say "not sure".** Fewer than 3 kinds of evidence, strong clues pointing both ways, or a gene whose calibration error is over 0.10. These three rules are ours and have not been validated.

**The app.** Plain HTML, CSS and JavaScript with no dependencies and no build step. A seeded generator makes 2,000 test records, so anyone gets the same numbers. A script recomputes the real-data check from ClinGen's public file. There are 44 automated tests, including ones that fail if the headline numbers in our documents stop matching the code.

## How we evaluated it

**Main measure:** accuracy on the cases the tool answers, always reported with how many it answers [8, 9].

**Fair baseline:** the same score on the same records, forced to answer every one.

On 2,000 made-up test cases it answers 910 (45.5%) and gets 95.4% of those right, compared with 79.1% when forced to answer all of them.

### Made-up cases

| What the tool may refuse | Answered | Right, of those answered |
|---|---|---|
| Nothing (baseline) | 2,000 (100%) | 79.1% |
| Probability 30% to 70% | 1,330 (66.5%) | 89.8% |
| Probability 10% to 90% (default) | 910 (45.5%) | 95.4% |
| Probability 1% to 99% | 331 (16.6%) | 98.2% |
| Decided by points, 0 to +5 refused | 878 (43.9%) | 95.4% |

The default is the published uncertain range [3], not a tuned setting.

### Real ClinGen reviews (a separate check)

ClinGen expert panels are groups of specialists who publish their variant decisions with the clue codes they used. We added up those codes with our point values, using a rule written into the scoring script before we ran it.

| Experts said | Points say harmful | Points say not sure | Points say harmless |
|---|---|---|---|
| Harmful | 6,924 | 36 | 4 |
| Uncertain | 17 | 3,568 | 404 |
| Harmless | 0 | 31 | 3,092 |

Of the 10,441 directions the point score gave, 10,016 (95.9%) matched the experts. It said "not sure" on 3,635 (25.8%). Where both picked a side, they matched 10,016 of 10,020.

### What this means in plain words

Declining the middle removes many mistakes on the made-up cases, but sends more than half of them to a person. On the real reviews, adding up the experts' own clues usually lands where the experts did. Neither result shows that the tool is right about biology.

## Where it fails

- **The made-up test is circular.** The right answers come from the same formula as the score, plus noise and errors we planted. It tests the machinery only.
- **It tests only the probability cut-off.** The made-up records have no individual clues, so our three extra rules are not measured by it.
- **The real-data check is circular too.** Experts use the same kind of codes and choose each code's strength. With default strengths instead, expert-uncertain reviews called harmful rise from 17 to 869.
- **The real-data check is not the whole tool.** It is points only. 4,315 reviews use codes we do not include. On the 9,761 that do not, our full rules would say "not sure" on 60.9%.
- **404 variants that experts left open are called harmless by the points.** 322 of them scored exactly -1, and 224 of those rest on a single computer prediction. One could argue the line should be -2 [3]. We saw this after scoring and did not change the rule.
- **The edges are inconsistent.** The made-up test treats 0 points as harmless (135 of the 910 answers), which the point system calls uncertain. The app also answers at 6 points, which is 89.99% and shows as 90.0%, although the case screen says it answers only above 90%.
- **Related clues can be counted twice**, because clues are treated as independent [2].
- **The gene check had an easy job.** It learns from the generator's own answers, about 400 per gene, far more than most real genes have. The planted errors are not a discovery about any real gene.
- **Nobody outside the project has tested it.**

## Who benefits and who could be harmed

Students and new reviewers can practise seeing which clue is missing and why clues that disagree should not be averaged.

Harm would come from treating it as a diagnosis. A patient or family could read "likely harmless" as reassurance, and the 404 cases show how thin that can be. Population-frequency clues are also only as representative as their databases, so people from under-represented ancestries can be left with more uncertain results. That is why every screen says it is not for clinical use.

## Prior work and what is different

The [ClinGen Pathogenicity Calculator](https://doi.org/10.1186/s13073-016-0391-z) already turns evidence codes into a classification. [AlphaMissense](https://doi.org/10.1126/science.adg7492) already leaves a middle group without a harmful or harmless label. The idea of declining to answer is old [8, 9], and checking calibration is standard [6, 7]. What we built is a teaching interface where the refusal is the main event: you move clues on a balance and see why it will not answer and what would change that.

## Challenges and what we learned

A probability cut-off and a point cut-off sound the same but disagree at 0 and +6 points. A high agreement number on real reviews looked like proof until we asked where the experts' labels come from. We learned that an accuracy figure means little without the share of cases answered and an honest account of where the right answers came from.

## What's next

- Test with students and reviewers: can they name the missing clue faster than with a bare score?
- Run the real-data protocol on the Method page: one pinned ClinVar release, overlapping sources removed, whole genes and later dates held out.
- Fix the edge behaviour at 0 and +6 points.

## Attribution

Curated content from the Clinical Genome Resource (www.clinicalgenome.org), CC0 1.0, accessed December 25, 2026. Typefaces: Archivo and IBM Plex Mono, SIL Open Font License. The video shows the evidence grid from Figure 1 of [Patel et al. 2017, Genome Medicine](https://doi.org/10.1186/s13073-016-0391-z), cropped, CC BY 4.0.

## Built with

JavaScript, HTML, CSS, SVG, Node.js test runner, Vercel. No frameworks or build step.

## AI disclosure

AI assistants were used for planning, code, tests, design and drafting text, including Muse and Claude. An AI-generated concept image was used as a visual reference for the helix; it is not included. The demo video's voiceover was generated with ElevenLabs. The app runs no AI model. The sixteen cases and the benchmark are synthetic; the consistency check uses public ClinGen data.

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
