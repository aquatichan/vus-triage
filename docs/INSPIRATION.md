# Inspiration notes (written before the seven-page code)

## Patterns, and what each becomes here

**1. Criteria as switches, with the score reacting.**
Illumina Emedgene's ACMG wizard shows each criterion as a tag the user can set, keeps a cumulative
pathogenicity bar, and offers "Revert manual changes".
<https://help.bioinsight.illumina.com/emedgene/emedgene-analyze-manual/variant_page/evidence_section/acmg_snv_classification_wizard>
Here: each criterion is a weight on a balance scale. The beam and pointer are the score. "Reset this
case" reverts to the seeded evidence. What Emedgene does not centre, and we do, is the refusal: when
the gate is shut the screen says so before it says anything else.

**2. The object is the explanation.**
Bartosz Ciechanowski's mechanical watch article puts draggable objects next to the sentence they
prove. <https://ciechanow.ski/mechanical-watch/>
Here: no separate chart explains the rule. The helix reads top to bottom as evidence, gate, call.
Taking a rung off changes the gate. The scale tilts because the points changed.

**3. A decision leaves a record.**
ClinGen's Variant Curation Interface computes a classification from the evidence a biocurator
selects, and classifications carry a status such as In-progress or Approved.
<https://pmc.ncbi.nlm.nih.gov/articles/PMC8764818>
Here: every case ends in the triage report as called or refused, with its reasons, what would change
it, and whether the evidence was edited. The report downloads and prints.

**4. Show the counts under a reliability diagram.**
Reliability diagrams (popularised for classifiers by Guo et al., 2017) are easy to over-read when
bins are thin. Here: bin counts are drawn under the plot, empty bins are drawn as gaps, and no line
joins the points.

## What did not help

Mobbin's search needs a paid plan. Awwwards listings gave titles and tags only.

## One committed look

- Flat fields, one per verdict: slate (empty), marigold (refused), red (leans pathogenic), blue
  (leans benign). Colour means a verdict or an outcome, nothing else.
- Archivo for words, IBM Plex Mono for every number.
- The product mark is two strands with the middle rung barred: the gate.
- Motion only on a change of state: the beam settling, a weight landing, the gate dropping.
