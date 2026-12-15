# Search Phenomics Lab

**Let's make SEO knowledge verifiable.**

A community research initiative from WordLift and the creators of [SEOntology](https://seontology.github.io/seontology/). We turn SEO and AI visibility assumptions into falsifiable experiments, reusable evidence and machine-checkable claim policies.

## Start here

- [Open the live lab](https://wordlift.github.io/search-phenomics-lab/) or use the source files locally (index.html and workbench.js). No accounts, backend, API calls or credentials.
- [Manifesto](MANIFESTO.md) — why empirical research, knowledge graphs and Lean belong together.
- [Lab 001: semantic enrichment and citation probability](experiments/001-semantic-alignment.md) — teaching exercise and prospective research protocol.
- [Test 001: topical coverage](experiments/002-topical-coverage.md) — a second community research question (historical research E01).
- [Lean proof](lean/ClaimGate.lean) — formal teaching policy.
- [Contribute an assumption or replication](CONTRIBUTING.md).

## Workbench v0.3

[Open the workbench](https://wordlift.github.io/search-phenomics-lab/). Define your own AI visibility hypothesis, import up to 100 paired observations (CSV, JSON or workbench JSON-LD), set direction and thresholds, and export an evidence graph and Lean proof. Supports paired binary McNemar and paired integer sign tests; other designs are explicitly unsupported. See [the data contract and limitations](WORKBENCH.md). User-supplied evidence is not automatically authenticated. Conditional readiness is never an empirical authorization.

## Five-minute lab (original v0.2)

[Open the preserved teaching lab](lab-001.html).

1. Edit the 12 matched synthetic query pairs, or select a preset.
2. Compare citation rates and the exact paired test.
3. Simulate evidence requirements. Export the JSON-LD evidence graph and Lean source.
4. Paste the exported code into the [Lean Playground](https://live.lean-lang.org/).
5. Uncomment the deliberately false example to challenge the Lean kernel.

## What Lean actually verifies (v0.2)

The exported file contains the twelve raw paired Boolean observations, not an asserted statistical-pass flag. Lean recomputes original/enriched citation counts, discordant counts, the exact two-sided McNemar/binomial p-value as an integer fraction, the positive-direction 0.05 rule and the claim policy. The browser's expected results must agree with these computations. CI tests all 91 discordant-count configurations in JavaScript against independent coin-sequence enumeration, compiles 19 generated Lean scenarios and checks five deliberate counterexamples. This is a bounded reference implementation, not a proof of the statistical model or the truth of design flags. It is not designed for arbitrarily large samples.

**All original Lab 001 observations are synthetic.** The browser does not execute Lean. Its export uses an illustrative vocabulary, not an official SEOntology extension. A positive toy result is never empirical evidence or a ranking-factor discovery. Real studies need independently justified premises, suitable designs and uncertainty analysis.

## Hosting

This is a static website. Repository administrators can enable GitHub Pages from Settings → Pages → Deploy from a branch → main / (root). Public site: https://wordlift.github.io/search-phenomics-lab/.

Only public-safe teaching assets belong here. Restricted evidence, customer data and credentials are excluded. Public licensing is pending maintainer approval; do not assume an open-source license has already been granted.

References: [AgentGEO](https://arxiv.org/abs/2603.09296), [Lean](https://lean-lang.org/), [SEOntology](https://seontology.github.io/seontology/), [PROV-O](https://www.w3.org/TR/prov-o/), [SHACL](https://www.w3.org/TR/shacl/).

## Agent-assisted research

Copy the prompt from the workbench into ChatGPT or Claude. Native WebMCP discovery is browser-dependent; manual import is always available. New research template: [Agentic experience journey analysis](experiments/003-agentic-journey.md), a paired goal-completion test, not automatic session reconstruction.

## Observational research

Import AJA HTML or normalized JSON in Observational mode. Compare stage reach, ordered progression and missing continuation, export minimized evidence and Lean verification. No conversion or causal inference. See [the data contract](WORKBENCH.md).
