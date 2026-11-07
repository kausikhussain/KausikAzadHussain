import type { Project } from "../types";

/**
 * DI-UGMT: first-authored, unpublished IEEE-format manuscript.
 *
 * Verification notes: docs/verification/di-ugmt.md
 * Honesty rules specific to this page:
 *  - Never "published", "accepted", "IEEE paper" or "under review" (the last is unverified).
 *  - No numeric results anywhere: the public repo holds no training or evaluation code,
 *    and its own docs mark every number SOURCE-REPORTED.
 *  - No PyTorch / framework claims: none is evidenced in the repo.
 *  - Numbers that do appear below are method settings or dataset facts, never outcomes.
 */
export const diUgmt: Project = {
  slug: "di-ugmt",
  title: "DI-UGMT",
  tagline: "Uncertainty-gated Mean Teacher for Wi-Fi indoor localization under device shift",
  summary:
    "A lead-authored, unpublished IEEE-format manuscript on semi-supervised Wi-Fi RSSI indoor localization. It pairs a per-scan standardization that cancels additive device gain offsets with structured RF perturbation and a reliability gate that decides how much the student should trust each unlabeled scan. Evaluated on the UJIIndoorLoc benchmark.",
  categories: ["research", "ai"],
  featured: true,
  order: 4,
  year: "2026",
  status: { label: "Unpublished manuscript", tone: "research" },
  accent: "#a99bff",
  visual: "research-figure",
  visualCaption:
    "Illustrative schematic of the student–teacher loop and reliability gate. Not measured data and not a figure reproduced from the manuscript.",

  overview:
    "DI-UGMT (the repository expands it as Device-Invariant Uncertainty-Gated Mean Teacher) is a semi-supervised method for locating a phone inside large multi-building, multi-floor sites from the Wi-Fi signal strengths it sees. Kausik is first of five authors on the manuscript, written with colleagues at Silicon Institute of Technology, Sambalpur. It is an author-prepared, IEEE-format paper, not yet peer-reviewed or published. The public repository holds the LaTeX source, the compiled PDF, the figures and the scripts that build them. It does not include training or evaluation code, so this page explains the method and the evaluation design but shows no result numbers.",
  problem:
    "Wi-Fi fingerprinting needs labelled site surveys, which are slow and go stale. Semi-supervised Mean Teacher training can learn from cheap unlabelled scans instead, but the manuscript identifies three ways it breaks in practice. Different phones read the same access point with different gain offsets, and nothing calibrates for that. The usual small Gaussian input noise does not resemble real shadowing or access points switching off. A fixed consistency weight lets the student copy confident-but-wrong teacher predictions when unlabelled scans come from places the labelled data never covered.",
  whyItMatters:
    "Indoor positioning underpins navigation, asset tracking and emergency response in buildings where GPS does not reach. A model that stays usable when a new phone model or a changed access-point layout appears, without a fresh labelled survey, lowers the cost of keeping such a system working after deployment.",
  objectives: [
    "Make the input representation invariant to additive per-device gain offsets, without identifying the device or collecting calibration labels.",
    "Replace generic input noise with perturbations that resemble real RF failure modes: access points dropping out and small-scale fading on active channels.",
    "Weight each unlabelled sample's consistency loss by how reliable the teacher's target is, rather than trusting every sample equally.",
    "Evaluate under realistic shift: unseen phone models, chronologically later scans, streaming adaptation and access-point dropout.",
  ],
  solution:
    "Every scan is first standardized over its active access points only (P²): z-scores computed from the active APs' own mean and spread are clipped and mapped into a fixed range, and undetected APs are set to zero. Theorem 1 shows that this representation is unchanged when a device adds a constant gain offset to every active reading. During training, the student sees structurally perturbed scans (random AP dropout plus jitter on active channels), while an EMA teacher makes five Monte Carlo dropout passes over the clean scan. The spread of the teacher's coordinate predictions and the entropy of its floor prediction become an uncertainty weight, which is multiplied by a structural check of how much the scan's AP set overlaps the labelled data. That product gates each sample's consistency loss. After training, the teacher is deployed as a single deterministic network.",
  role: {
    title: "First author · research manuscript",
    team:
      "Five-author manuscript from the Department of CSE, Silicon Institute of Technology, Sambalpur: Sk Kausik Azad Hussain (first author), Lilu Sethi, Akash Das, Sunny K Sebu and Bijay Shankar Tripathy (corresponding author). The public repository has a single contributor, kausikhussain.",
    contributions: [
      "First author of the five-author manuscript; Bijay Shankar Tripathy is the corresponding author.",
      "Published and maintains the public repository as its sole committer: IEEEtran LaTeX source, compiled six-page PDF, bibliography and ten vector figures.",
      "Published the manuscript tooling with it: build_paper.py compiles the paper and checks the six-page budget, and generate_figures.py draws the figures with matplotlib from stored figure data.",
      "Published reproducibility and validation notes that state what the repository can rebuild (paper and figures), what it cannot (training and results), and which review items are still open.",
    ],
  },
  stack: [
    {
      group: "Method",
      items: [
        "Semi-supervised learning",
        "Mean Teacher (EMA teacher)",
        "Uncertainty estimation (MC dropout)",
        "Domain shift · device heterogeneity",
        "Wi-Fi RSSI fingerprinting",
        "UJIIndoorLoc benchmark",
      ],
    },
    { group: "Manuscript tooling", items: ["LaTeX / IEEEtran", "Tectonic", "Python", "matplotlib"] },
  ],
  features: [
    {
      title: "IEEE-format manuscript",
      detail:
        "Six-page IEEEtran source and compiled PDF with Theorem 1, Algorithm 1, four tables and ten references. Author-prepared, not peer-reviewed or published.",
      status: "implemented",
    },
    {
      title: "Reproducible paper build",
      detail:
        "scripts/build_paper.py compiles the LaTeX source (built with Tectonic) and fails if the paper exceeds its six-page budget.",
      status: "implemented",
    },
    {
      title: "Scripted figure pipeline",
      detail:
        "scripts/generate_figures.py renders ten vector figures from scripts/figure_data.json. Six of them are conceptual schematics rather than plots of measured data.",
      status: "implemented",
    },
    {
      title: "Reproducibility and validation notes",
      detail:
        "docs/ records what the repository can rebuild, that the raw dataset is not redistributed, and an open author-review item in the method's noise-loss definition.",
      status: "implemented",
    },
    {
      title: "Public training and evaluation code",
      detail:
        "Not in the repository yet. Until it is released, the results in the manuscript cannot be reproduced from public material, which is why this page shows none.",
      status: "planned",
    },
  ],
  architecture: {
    caption:
      "Method as described in the manuscript: P²-standardized scans feed a perturbed student and an MC-dropout EMA teacher. A reliability gate (AP overlap × teacher uncertainty) weights each unlabelled sample's consistency loss.",
    groups: [
      { id: "input", label: "Input & representation" },
      { id: "student", label: "Student path" },
      { id: "teacher", label: "Teacher path" },
      { id: "gate", label: "Reliability gate" },
      { id: "loss", label: "Objective" },
    ],
    nodes: [
      { id: "rssi", label: "RSSI scans", sub: "UJIIndoorLoc · labelled + unlabelled", group: "input", x: 6, y: 50 },
      { id: "p2", label: "P² standardization", sub: "active-AP z-score → [0.15, 0.85]", group: "input", x: 22, y: 50 },
      { id: "trf", label: "RF perturbation", sub: "AP dropout + active-channel jitter", group: "student", x: 40, y: 22 },
      { id: "student", label: "Student", sub: "building · floor · coordinate heads", group: "student", x: 62, y: 22 },
      { id: "teacher", label: "MC-dropout teacher", sub: "EMA copy · M = 5 passes", group: "teacher", x: 44, y: 78 },
      { id: "gate", label: "Reliability gate g", sub: "AP overlap × uncertainty", group: "gate", x: 66, y: 78 },
      { id: "loss", label: "Gated objective", sub: "L_d + w_c(e)·[L_n + mean(sg[g]·ℓ_cons)]", group: "loss", x: 84, y: 50 },
      { id: "deploy", label: "Deployed teacher", sub: "deterministic, M = 1", group: "teacher", x: 94, y: 86 },
    ],
    edges: [
      { from: "rssi", to: "p2", label: "AP filter τ = 2", kind: "data" },
      { from: "p2", to: "trf", label: "x̃", kind: "data" },
      { from: "trf", to: "student", label: "T_RF(x̃)", kind: "data" },
      { from: "p2", to: "teacher", label: "clean x̃_U", kind: "data" },
      { from: "teacher", to: "gate", label: "σ²_pos · floor entropy", kind: "data" },
      { from: "student", to: "loss", label: "predictions", kind: "data" },
      { from: "teacher", to: "loss", label: "mean targets q̄, c̄", kind: "data" },
      { from: "gate", to: "loss", label: "per-sample weight", kind: "control" },
      { from: "student", to: "teacher", label: "EMA α = 0.995", kind: "control" },
      { from: "teacher", to: "deploy", label: "after training", kind: "control" },
    ],
  },
  workflow: [
    {
      title: "Filter and standardize",
      detail:
        "Keep access points with more than two distinct values across the training data, then map every labelled and unlabelled scan through the P² active-AP standardization.",
    },
    {
      title: "Pretrain the student",
      detail:
        "Train the student on labelled scans only with the supervised loss: cross-entropy for building and floor plus a weighted squared error on coordinates.",
    },
    {
      title: "Initialize the teacher and the source prior",
      detail:
        "Copy the student into the teacher, and record how often each access point is detected in the labelled data. That detection prior is what the overlap check compares new scans against.",
    },
    {
      title: "Gated consistency epochs",
      detail:
        "For each batch: perturb the labelled and unlabelled scans, run the student, run the teacher five times with dropout on the clean unlabelled scans, compute the gate from overlap and uncertainty, and update the student with Adam on the ramped, gated objective.",
    },
    {
      title: "EMA teacher update",
      detail:
        "After every student step, move the teacher's weights a small step towards the student's, so the teacher stays a smoothed average of recent students.",
    },
    {
      title: "Deploy deterministically",
      detail:
        "After training, run the teacher as a single deterministic pass (M = 1). Monte Carlo sampling is used only to decide what to learn from, not at inference time.",
    },
  ],
  decisions: [
    {
      title: "Per-scan standardization instead of device calibration",
      context:
        "Unseen phones add their own gain offset to every reading, and real deployments cannot run a labelled calibration walk for each new device model.",
      choice:
        "Standardize each scan over its own active access points (P²). A constant offset shifts the active mean but leaves deviations, spread and z-scores unchanged, which Theorem 1 states formally.",
      tradeoff:
        "No device identification or calibration data is needed. But the guarantee covers only additive offsets on the same active-AP set: it says nothing about gain-slope differences, nonlinear sensor responses or APs that one device detects and another does not. The absolute power level is also discarded.",
    },
    {
      title: "Structured RF perturbation over isotropic noise",
      context:
        "Mean Teacher relies on the student agreeing with the teacher under perturbation, and tiny Gaussian noise rarely resembles how Wi-Fi scans actually fail.",
      choice:
        "Drop each access point with probability 0.15 and add Gaussian jitter (σ = 0.04 in normalized units) only on channels that are actually active, then clip to the valid range.",
      tradeoff:
        "The augmentation targets AP outages and fading directly, but it introduces two more hyperparameters, and the manuscript does not calibrate them against measured fading statistics.",
    },
    {
      title: "Multiplicative reliability gate on the consistency loss",
      context:
        "When unlabelled scans come from areas the labelled set barely covers, a uniformly weighted consistency loss can reinforce the teacher's mistakes (confirmation bias).",
      choice:
        "Multiply a hard structural check (does the scan's active-AP set overlap the labelled data's detection profile?) by a soft uncertainty weight from coordinate variance and floor entropy across five MC-dropout passes. Stop gradients through the gate.",
      tradeoff:
        "Unreliable samples contribute little or nothing, but every unlabelled batch now costs five teacher passes. The overlap threshold of 0.02 is permissive and not justified in the text, and the uncertainty temperature is set by hand.",
    },
    {
      title: "Deploy the teacher, not the student",
      context: "The EMA teacher is a smoothed average of recent students and usually the more stable model of the two.",
      choice: "Ship the teacher as one deterministic forward pass after training.",
      tradeoff:
        "Inference stays as cheap as a plain network, but the deployed model gives no uncertainty estimate, so downstream systems cannot tell a confident position fix from a guess.",
    },
  ],
  challenges: [
    {
      problem: "Device heterogeneity: the evaluation phones never appear in the training data and read signal strength with their own offsets.",
      solution:
        "P² standardization removes additive offsets by construction, and Theorem 1 states exactly when that holds (at least two active APs, a constant shift across them).",
    },
    {
      problem:
        "Unlabelled data that does not match the labelled distribution, for example later scans concentrated in a building the labelled set covers less.",
      solution:
        "The dual-criterion gate down-weights or skips samples whose AP footprint barely overlaps the labelled data or whose teacher predictions disagree across dropout passes.",
    },
    {
      problem: "Presenting research honestly when the public repository cannot reproduce the reported numbers.",
      solution:
        "The repository labels every stored number as reported from the manuscript, documents what can and cannot be rebuilt, and this page shows the method and evaluation design with no result figures.",
    },
    {
      problem: "Keeping the manuscript internally consistent across equations, Algorithm 1 and figures within a six-page limit.",
      solution:
        "A scripted build enforces the page budget and a validation report tracks open items. One remains open: the teacher input for the noise loss L_n differs between its equation and Algorithm 1.",
    },
  ],
  results: [
    "Quantitative results are reported in the manuscript. They are not reproduced on this page because the public repository contains no training or evaluation code; they will be shared once the work is peer-reviewed or the code is released.",
    "Public repository with the LaTeX source, compiled six-page PDF, ten vector figures and build scripts: github.com/kausikhussain/DI-UGMT.",
  ],
  lessons: [
    "State a theorem's scope as carefully as its result. 'Shift-invariant' is true for additive offsets on a shared active-AP set and should not be read as broader than that.",
    "In semi-supervised learning, deciding which unlabelled samples to trust matters as much as how many there are.",
    "Augmentations work better when they model the physical failure mode. AP dropout says more about Wi-Fi than generic noise does.",
    "Reproducibility is part of the contribution. Results without code ask readers for trust, so the code release is the next real milestone.",
  ],
  future: [
    "Next: release the training and evaluation code, with seeds and the full hyperparameter schedule, so every reported number can be reproduced.",
    "Next: resolve the open noise-loss inconsistency and define the pretraining split used for streaming adaptation explicitly.",
    "Later: evaluate on more than one dataset and on additional device populations beyond UJIIndoorLoc.",
    "Later: extend the invariance analysis beyond additive offsets, for example to per-device gain slopes.",
  ],
  links: [{ label: "Manuscript & figures", href: "https://github.com/kausikhussain/DI-UGMT", kind: "github" }],
  research: {
    fullTitle:
      "Overcoming Device Heterogeneity and Unlabeled Distribution Mismatch in Semi-Supervised Wi-Fi Indoor Localization via Shift-Invariant Uncertainty-Gated Mean Teacher",
    publicationStatus:
      "Unpublished — lead-authored, IEEE-format manuscript (author-prepared). Not peer-reviewed or published.",
    authors: [
      { name: "Sk Kausik Azad Hussain", note: "First author" },
      { name: "Lilu Sethi" },
      { name: "Akash Das" },
      { name: "Sunny K Sebu" },
      { name: "Bijay Shankar Tripathy", note: "Corresponding author" },
    ],
    abstract:
      "Wi-Fi RSSI fingerprinting for large indoor spaces is held back by the cost of repeated site surveys and by accuracy loss when deployment conditions change. Semi-supervised Mean Teacher methods can exploit unlabelled crowdsourced scans, but they leave three gaps: uncalibrated gain differences between devices, input noise too weak to model shadowing or access-point outages, and a fixed consistency weight that lets errors accumulate under spatial mismatch. DI-UGMT is a lightweight semi-supervised framework for multi-building, multi-floor localization that addresses all three: a per-scan standardization that cancels additive device offsets without calibration walks, a structured perturbation combining access-point dropout with channel fading, and a reliability gate that weights consistency updates by access-point overlap and teacher uncertainty. The manuscript evaluates it on the UJIIndoorLoc benchmark in static semi-supervised training, online streaming adaptation and access-point dropout stress tests, with paired significance tests and edge-latency measurements. (Paraphrased from the manuscript; results omitted.)",
    contributions: [
      "Zero-onboarding invariant representation (P²): an active-AP standardization that provably cancels additive hardware gain offsets for unseen devices, with no device identification or labelled calibration.",
      "Physics-aware structured RF perturbation: access-point dropout coupled with multipath jitter on active channels only, in place of uniform Gaussian noise.",
      "Dual-criterion uncertainty gating: a per-sample reliability weight that multiplies structural AP overlap by Monte Carlo teacher uncertainty in 2D coordinates and floor entropy.",
      "An evaluation design on UJIIndoorLoc covering static semi-supervised training at two label fractions, streaming adaptation with ablations, AP-dropout sweeps, paired Wilcoxon tests and edge-latency measurement.",
    ],
    method: [
      {
        name: "Signal model",
        detail:
          "Each reading is modelled as the reference device's mean power at that location, plus a device gain offset Δg(d), plus temporal environmental drift, plus small-scale fading noise. Access points that are off or below receiver sensitivity read as a sentinel value. The active set A(x) is the set of APs actually detected in a scan.",
      },
      {
        name: "P² active-AP standardization",
        detail:
          "Compute the mean and standard deviation over the active APs only, convert each active reading to a z-score, clip it to ±2.5 and map it linearly into [0.15, 0.85]. Inactive APs become exactly 0, so 'not heard' is never confused with 'weak'.",
      },
      {
        name: "Theorem 1 (scope)",
        detail:
          "If a device adds the same constant Δg to every active reading and at least two APs are active, the P² representation is identical to the reference device's. It does not cover multiplicative gain differences, nonlinear responses, or changes in which APs are detected.",
      },
      {
        name: "Structured RF perturbation T_RF",
        detail:
          "Add Gaussian jitter only on active channels, drop each feature with probability 0.15, then clip to [0, 1]. The student is trained on perturbed views; the teacher sees clean scans.",
      },
      {
        name: "Monte Carlo teacher",
        detail:
          "The teacher is an exponential moving average of the student. For unlabelled scans it runs five dropout-enabled passes, averages the building and floor distributions and the coordinates, and measures their spread.",
      },
      {
        name: "Dual-criterion reliability gate",
        detail:
          "A hard overlap test asks whether the scan's active APs overlap the labelled data's detection profile. A soft weight decays with coordinate variance and with normalized floor entropy. Their product, with gradients stopped, scales each sample's consistency loss.",
      },
      {
        name: "Objective and schedule",
        detail:
          "Supervised loss on labelled data plus a ramped weight times the noise loss and the mean gated consistency loss. The ramp grows smoothly from near zero to one over the semi-supervised epochs, and the student is updated with Adam.",
      },
      {
        name: "Deployment",
        detail: "After training the teacher runs as a single deterministic pass (M = 1), so inference cost matches a plain network.",
      },
    ],
    equations: [
      {
        label: "P² standardization",
        expression:
          "z_j = (x_j − μ_A(x)) / σ_A(x)\nx̃_j = 0.15 + 0.85 · (clip(z_j, −2.5, 2.5) + 2.5) / 5.0   if j ∈ A(x)\nx̃_j = 0                                               otherwise",
        explanation:
          "μ_A and σ_A are the mean and standard deviation over active APs only (a small ε₀ keeps σ_A positive). Active readings land in [0.15, 0.85]; undetected APs are 0.",
      },
      {
        label: "Theorem 1: additive-shift invariance",
        expression: "x′_j = x_j + Δg(d′)  ∀ j ∈ A(x),  |A(x)| > 1   ⇒   P²(x′) = P²(x)",
        explanation:
          "A constant offset moves μ_A by Δg and leaves every centred deviation, σ_A and z-score unchanged. The guarantee holds only for this additive, shared-active-set case.",
      },
      {
        label: "Structured RF perturbation",
        expression:
          "T_RF(x̃) = clip( (x̃ + m_act(x̃) ⊙ ξ) ⊙ b_keep, 0, 1 )\nm_act = I(x̃ > 0),  ξ ~ N(0, σ_fade²),  b_keep ~ Bernoulli(1 − p_drop)",
        explanation:
          "I(·) is the indicator function and ⊙ is element-wise multiplication. Independent per-feature jitter (σ_fade = 0.04) touches only active channels, and each feature is dropped with p_drop = 0.15.",
      },
      {
        label: "Structural overlap weight",
        expression:
          "p_src,j = (1/n_L) Σ_i I(x̃_L,i,j > 0)\nr_overlap(x̃_U) = (a^T p_src) / (‖a‖₁ + ε₀),  a = I(x̃_U > 0)\nw_overlap = I(r_overlap ≥ γ_ov),  γ_ov = 0.02",
        explanation:
          "p_src is how often each AP is detected in labelled data. A scan whose active APs are almost never seen in the labelled set is excluded from consistency training.",
      },
      {
        label: "Teacher uncertainty weight",
        expression:
          "σ̂²_pos = (1/M) Σ_m ‖ĉ^(m) − c̄‖₂²\nH̃_F = −(1 / log N_F) Σ_k q̄_F,k · log(q̄_F,k + ε₀)\nw_unc = exp(−σ̂²_pos / τ_pos) · (1 − H̃_F),  τ_pos = 0.005",
        explanation:
          "Across M = 5 dropout passes, c̄ is the mean coordinate prediction and q̄_F the mean floor distribution. High spread or a flat floor distribution pushes the weight towards 0.",
      },
      {
        label: "Reliability gate",
        expression: "g(x̃_U) = w_overlap(x̃_U) · w_unc(x̃_U)  ∈ [0, 1]",
        explanation: "A hard structural check multiplied by a soft epistemic weight.",
      },
      {
        label: "Losses",
        expression:
          "L_d = CE(b̂_s, b) + CE(f̂_s, f) + 10 · MSE(ĉ_s, c)\nℓ_cons = ‖softmax(b̂_s) − q̄_B‖² + ‖softmax(f̂_s) − q̄_F‖² + 10 · ‖ĉ_s − c̄‖²",
        explanation:
          "Supervised loss on labelled scans, and a per-sample consistency loss between the student's prediction on the perturbed scan and the teacher's Monte Carlo mean on the clean scan.",
      },
      {
        label: "Total objective with ramp-up",
        expression:
          "L_total = L_d + w_c(e) · [ L_n + (1/|B_U|) Σ_i sg[g(x̃_U,i)] · ℓ_cons,i ]\nw_c(e) = exp(−5 · (1 − e / E_SSL)²)",
        explanation:
          "sg is stop-gradient, so the gate weights the loss without being optimized itself. w_c ramps the unsupervised terms up over the semi-supervised epochs.",
      },
      {
        label: "EMA teacher update",
        expression: "θ_t ← α · θ_t + (1 − α) · θ_s,   α = 0.995",
        explanation: "Applied after every student step, so the teacher is a slow, smoothed average of the student.",
      },
      {
        label: "EvAAL 3D error (evaluation metric)",
        expression: "E_3D = p_b · I(b̂ ≠ b) + p_f · |f̂ − f| + ‖p̂ − p‖₂",
        explanation:
          "The standard UJIIndoorLoc competition metric: a fixed penalty for the wrong building, a per-floor penalty, plus horizontal Euclidean error in metres.",
      },
    ],
    evaluation:
      "All experiments use UJIIndoorLoc (19,937 training and 1,111 validation fingerprints across three buildings). After filtering, 428 access points remain. The four phone models in the validation set never appear among the training devices, which is what makes device shift real here. The validation set is split chronologically into two periods, Dataset B and Dataset C, which concentrate on different buildings. Three protocols are reported: static semi-supervised training with 25% and 50% of labels; online streaming adaptation (adapt on unlabelled Dataset B, evaluate on Dataset C) with ablations of the standardization, the perturbation and the gate; and an access-point dropout sweep at 0%, 20% and 40%. Metrics are EvAAL 3D error with median, IQR, 90th percentile, 2D error, building and floor accuracy, plus CPU/GPU latency, parameter count and memory. Baselines are fully supervised wKNN (k = 5) and Random Forest, a supervised SIMO-DNN at the same label fractions, and a recent Mean Teacher baseline for Wi-Fi RSSI (Li et al.). Comparisons use paired Wilcoxon signed-rank tests. The numbers themselves are reported in the manuscript and deliberately not reproduced here.",
    limitations: [
      "Single dataset: every experiment uses UJIIndoorLoc, so generalization to other buildings, device populations or AP densities is untested.",
      "Theorem 1 covers only additive gain offsets on a shared active-AP set. It does not cover gain-slope differences, nonlinear responses or devices detecting different APs.",
      "No public implementation: the repository has no training, model or evaluation code, weights, seeds or full hyperparameter schedule, so results cannot be independently reproduced yet.",
      "Under-specified details: the student's layer widths, pretraining and SSL epoch counts, learning rate, batch size, the number of runs behind each mean ± std, and the streaming pretraining split are not stated in the text.",
      "One open internal inconsistency: the teacher input for the noise loss L_n differs between its equation and Algorithm 1.",
      "The gate's overlap threshold (0.02) is permissive and not justified, and no experiment isolates negative transfer directly.",
    ],
  },
  kaiPrompts: [
    "What problem does DI-UGMT solve?",
    "How does the DI-UGMT reliability gate decide which unlabelled scans to trust?",
    "What exactly does Theorem 1 prove, and what does it not cover?",
    "Is the DI-UGMT paper published?",
  ],
  sources: [
    "https://github.com/kausikhussain/DI-UGMT",
    "https://raw.githubusercontent.com/kausikhussain/DI-UGMT/HEAD/README.md",
    "https://raw.githubusercontent.com/kausikhussain/DI-UGMT/HEAD/DI_UGMT_IEEE_Final.tex",
    "https://raw.githubusercontent.com/kausikhussain/DI-UGMT/HEAD/docs/reproducibility.md",
    "https://raw.githubusercontent.com/kausikhussain/DI-UGMT/HEAD/docs/validation_report.md",
    "https://raw.githubusercontent.com/kausikhussain/DI-UGMT/HEAD/scripts/generate_figures.py",
    "https://raw.githubusercontent.com/kausikhussain/DI-UGMT/HEAD/references.bib",
    "https://api.github.com/repos/kausikhussain/DI-UGMT/contributors",
    "https://api.github.com/repos/kausikhussain/DI-UGMT/git/trees/HEAD?recursive=1",
  ],
};
