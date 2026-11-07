# Verification: DI-UGMT (`src/content/projects/di-ugmt.ts`)

Repo: https://github.com/kausikhussain/DI-UGMT
Research digest: `docs/research/verified-facts.json` (DI-UGMT entries), `docs/research/summary.txt`.
Re-read for this page on 2026-11-07: `README.md` and `DI_UGMT_IEEE_Final.tex` (via a summarizing fetch tool, so
equations were checked against a close paraphrase, not a verbatim copy; spot-check against the PDF before launch).

Base for raw links below: `https://raw.githubusercontent.com/kausikhussain/DI-UGMT/HEAD/`

## Claims → evidence

| Claim on the page | Evidence |
| --- | --- |
| Full title "Overcoming Device Heterogeneity and Unlabeled Distribution Mismatch in Semi-Supervised Wi-Fi Indoor Localization via Shift-Invariant Uncertainty-Gated Mean Teacher" | `DI_UGMT_IEEE_Final.tex` (\title); `README.md` |
| "DI-UGMT" expanded as Device-Invariant Uncertainty-Gated Mean Teacher | `README.md` |
| Unpublished, author-prepared, IEEE-format manuscript; not an official IEEE publication | `README.md` ("not an official IEEE publication"); no preprint found (web search in research) |
| Five authors, order, corresponding author, Silicon Institute of Technology, Sambalpur | `DI_UGMT_IEEE_Final.tex` author block; `README.md` |
| Sole repo committer: kausikhussain | https://api.github.com/repos/kausikhussain/DI-UGMT/contributors |
| Repo contents: .tex, PDF, references.bib, 10 figure PDFs, build/figure scripts, docs | https://api.github.com/repos/kausikhussain/DI-UGMT/git/trees/HEAD?recursive=1 |
| No training / model / evaluation code in repo | Same tree listing; `docs/reproducibility.md` |
| Six pages, Theorem 1, Algorithm 1, four tables, ten references | `README.md`; `docs/validation_report.md`; `references.bib` (10 entries) |
| build_paper.py compiles and checks the six-page budget; Tectonic used | `scripts/build_paper.py`; `docs/validation_report.md` |
| generate_figures.py draws figures with matplotlib from figure_data.json; Figs 1–6 are schematics | `scripts/generate_figures.py` ("conceptual diagram, not measured data") |
| Reproducibility notes: dataset not redistributed, no code/weights/seeds | `docs/reproducibility.md` |
| Open item: teacher input for L_n differs between its equation and Algorithm 1 | `docs/validation_report.md` |
| Abstract paraphrase (three gaps, three components, three protocols) | `DI_UGMT_IEEE_Final.tex` abstract |
| Contributions list (P², structured RF perturbation, dual gate, evaluation) | `DI_UGMT_IEEE_Final.tex` introduction |
| Signal model and active set A(x) | `DI_UGMT_IEEE_Final.tex` method section |
| P² equation, clip ±2.5, map to [0.15, 0.85], inactive → 0 | `DI_UGMT_IEEE_Final.tex`; `README.md` |
| Theorem 1 assumptions (constant additive Δg on active set, \|A(x)\| > 1) and proof idea | `DI_UGMT_IEEE_Final.tex` |
| T_RF: active-channel jitter σ_fade = 0.04, AP dropout p_drop = 0.15, clip [0,1] | `DI_UGMT_IEEE_Final.tex`; `README.md` |
| Overlap weight with γ_ov = 0.02 and detection prior p_src | `DI_UGMT_IEEE_Final.tex` |
| MC teacher M = 5, dropout 0.15; σ²_pos; normalized floor entropy; τ_pos = 0.005 | `DI_UGMT_IEEE_Final.tex` |
| Gate g = w_overlap · w_unc | `DI_UGMT_IEEE_Final.tex`; `README.md` |
| L_d, ℓ_cons (weight 10 on coordinates), total objective with stop-gradient, ramp-up exp(−5(1−e/E)²) | `DI_UGMT_IEEE_Final.tex` |
| EMA α = 0.995 each iteration | `DI_UGMT_IEEE_Final.tex` |
| Deployed teacher deterministic (M = 1) | `DI_UGMT_IEEE_Final.tex` Algorithm 1; `README.md` |
| Algorithm 1 steps (AP filter τ = 2 → 428 APs, P², pretrain, teacher init, source prior, SSL epochs with Adam, EMA) | `DI_UGMT_IEEE_Final.tex` |
| UJIIndoorLoc: 19,937 train / 1,111 validation, 3 buildings | `DI_UGMT_IEEE_Final.tex`; `docs/reproducibility.md` |
| Validation phones never in training devices | `DI_UGMT_IEEE_Final.tex`; `docs/reproducibility.md` |
| Dataset B / C chronological split, different building concentration | `DI_UGMT_IEEE_Final.tex` |
| Protocols: static SSL at 25% / 50% labels; streaming B→C with ablations; AP dropout 0/20/40% | `DI_UGMT_IEEE_Final.tex` |
| Metrics, baselines (wKNN k=5, RF, SIMO-DNN, Mean Teacher by Li et al.), paired Wilcoxon | `DI_UGMT_IEEE_Final.tex`; `references.bib` (arXiv:2407.13303) |
| Limitations: single dataset; theorem scope; no code; unreported hyperparameters / runs; Dataset A undefined; γ_ov unjustified | Research digest contradictions + `.tex` reading |

## Deliberately NOT shown

- Any numeric result (3D error, accuracy, p-values, latency, parameter count, memory). The repo stores them only as
  SOURCE-REPORTED values (`scripts/figure_data.json`) with no code to reproduce them.
- "Under review" / any venue status. It appears only in the README citation template and is unverified.
- "Published", "accepted", "IEEE paper", "open-source code", "implemented in PyTorch". None is supported.
- The abstract's blanket significance claim and "eliminates negative transfer": broader than the reported comparisons
  (Table 2 has an ablation at a weaker p-value, and no experiment isolates negative transfer).

## Naming note

The owner's brief calls the method "Shift-Invariant Uncertainty-Gated Mean Teacher"; that wording is in the manuscript's
title. The repository README expands the acronym DI-UGMT as "Device-Invariant Uncertainty-Gated Mean Teacher". The page
uses the manuscript's exact title in `research.fullTitle` and mentions the README expansion once in the overview.
Recommend the owner aligns the two in the next revision (the acronym "DI" does not match "Shift-Invariant").

## Owner must confirm

1. Publication status. The page says "Unpublished — lead-authored, IEEE-format manuscript (author-prepared). Not peer-reviewed or published." If it has been submitted, confirm the venue and status with evidence before we add it.
2. Division of work among the five authors (who designed the method, ran the experiments, wrote which sections). The page claims only first authorship and the public repository, not that Kausik trained the models.
3. Whether the co-authors and the corresponding author are happy to be named on a personal portfolio.
4. Whether and when the training and evaluation code will be released. The "planned" feature and future items say "next", not a date.
5. Preferred method name: "Shift-Invariant" (title) vs "Device-Invariant" (README expansion of DI).
6. Equations were checked through a summarizing fetch of the .tex, not verbatim. Spot-check symbols against the PDF, in particular the consistency-loss weights and the ramp-up formula.
