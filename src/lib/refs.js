/*
 * The one reference list. writeup.md, README.md and docs/devpost.md carry the
 * same strings; test/docs.test.js fails if any of them drifts.
 */
(function (global) {
  "use strict";
  var REFS = [
    ["Richards S, Aziz N, Bale S, Bick D, Das S, Gastier-Foster J, Grody WW, Hegde M, Lyon E, Spector E, Voelkerding K, Rehm HL; ACMG Laboratory Quality Assurance Committee. Standards and guidelines for the interpretation of sequence variants: a joint consensus recommendation of the American College of Medical Genetics and Genomics and the Association for Molecular Pathology. Genetics in Medicine. 2015;17(5):405–424. doi:10.1038/gim.2015.30. PMID: 25741868.", "https://doi.org/10.1038/gim.2015.30"],
    ["Tavtigian SV, Greenblatt MS, Harrison SM, Nussbaum RL, Prabhu SA, Boucher KM, Biesecker LG; ClinGen Sequence Variant Interpretation Working Group. Modeling the ACMG/AMP variant classification guidelines as a Bayesian classification framework. Genetics in Medicine. 2018;20(9):1054–1060. doi:10.1038/gim.2017.210. PMID: 29300386.", "https://doi.org/10.1038/gim.2017.210"],
    ["Tavtigian SV, Harrison SM, Boucher KM, Biesecker LG. Fitting a naturally scaled point system to the ACMG/AMP variant classification guidelines. Human Mutation. 2020;41(10):1734–1737. doi:10.1002/humu.24088. PMID: 32720330.", "https://doi.org/10.1002/humu.24088"],
    ["Pejaver V, Byrne AB, Feng BJ, Pagel KA, Mooney SD, Karchin R, O'Donnell-Luria A, Harrison SM, Tavtigian SV, Greenblatt MS, Biesecker LG, Radivojac P, Brenner SE; ClinGen Sequence Variant Interpretation Working Group. Calibration of computational tools for missense variant pathogenicity classification and ClinGen recommendations for PP3/BP4 criteria. American Journal of Human Genetics. 2022;109(12):2163–2177. doi:10.1016/j.ajhg.2022.10.013. PMID: 36413997.", "https://doi.org/10.1016/j.ajhg.2022.10.013"],
    ["Tejura M, Fayer S, McEwen AE, Flynn J, Starita LM, Fowler DM. Calibration of variant effect predictors on genome-wide data masks heterogeneous performance across genes. American Journal of Human Genetics. 2024;111(9):2031–2043. doi:10.1016/j.ajhg.2024.07.018. PMID: 39173626.", "https://doi.org/10.1016/j.ajhg.2024.07.018"],
    ["Naeini MP, Cooper GF, Hauskrecht M. Obtaining well calibrated probabilities using Bayesian binning. Proceedings of the 29th AAAI Conference on Artificial Intelligence. 2015:2901–2907. doi:10.1609/aaai.v29i1.9602.", "https://doi.org/10.1609/aaai.v29i1.9602"],
    ["Guo C, Pleiss G, Sun Y, Weinberger KQ. On calibration of modern neural networks. Proceedings of the 34th International Conference on Machine Learning (PMLR 70). 2017:1321–1330.", "https://proceedings.mlr.press/v70/guo17a.html"],
    ["Chow CK. On optimum recognition error and reject tradeoff. IEEE Transactions on Information Theory. 1970;16(1):41–46. doi:10.1109/TIT.1970.1054406.", "https://doi.org/10.1109/TIT.1970.1054406"],
    ["El-Yaniv R, Wiener Y. On the foundations of noise-free selective classification. Journal of Machine Learning Research. 2010;11:1605–1641.", "https://jmlr.org/papers/v11/el-yaniv10a.html"],
  ].map(function (row, i) { return { n: i + 1, text: row[0], url: row[1] }; });

  if (typeof module !== "undefined" && module.exports) module.exports = REFS;
  global.VUSRefs = REFS;
})(typeof window !== "undefined" ? window : globalThis);
