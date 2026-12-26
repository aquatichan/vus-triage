# VUS Triage: short Devpost description and demo beats

The cases and benchmark are synthetic; one panel uses public ClinGen data. Not for clinical use.

## Description

Many genetic test results come back as a "variant of uncertain significance" (VUS): a change in a gene
that there is not yet enough evidence to call harmful or harmless. VUS Triage is a learning prototype
that says "not sure" instead of guessing. You add or remove pieces of evidence and watch the estimated
chance move, with the reason whenever it will not answer.

On 2,000 made-up test variants, saying "not sure" from 10% to 90% answers 910 of them (45.5%) and gets
868 right (95.4%). Forced to answer all 2,000, it gets 79.1% right. The average miss between predicted
and observed rates is 0.0344 overall but 0.1404 and 0.1484 in two genes, where we planted errors to
show that the per-gene check catches them.

The labels come from the same formula as the score, so this tests the machinery, not biology.

On 14,076 public ClinGen expert reviews, the app's point values agreed with the experts on 10,016 of
10,441 directions they gave (95.9%) and said "not sure" on 25.8%. This is points only, without the
tool's extra rules, and the experts use the same codes, so it is not independent proof.

## Demo beats (2 minutes)

1. Start: say what a VUS is and that the tool may answer "not sure".
2. All cases, open Q02: 90.0% and still not sure, because only two kinds of evidence.
3. Add "Predicted damaging": it answers. Add "Seen in healthy adult": back to not sure.
4. Gene check: 0.0344 overall, then SYN-G4 and SYN-G5.
5. Not sure page: 79.1% when always answering, 95.4% on the 45.5% it answers.
6. Real data page: 10,016 of 10,020, and why that is not proof.
7. Limits: not for clinical use.
