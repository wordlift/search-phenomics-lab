# Lab 001 — Semantic alignment and AI citation probability

## Research question
Does adding relevant, accurate facts, entities and relationships to visible web content increase the probability of citation for held-out queries? Motivated by [AgentGEO](https://arxiv.org/abs/2603.09296), not a reproduction of that study.

## Teaching exercise
Twelve synthetic paired binary outcomes (original and enriched). Calculate the difference in citation rates and exact two-sided McNemar p-value. Only discordant pairs enter the test; under the null their directions must be independent and exchangeable. Presets: weak (6 gains, 1 loss, p=.125), strong (8 gains, 0 losses, p=.0078125), null (3 gains, 3 losses, p=1). A toy rule requires positive direction, p≤.05 and five simulated evidence flags. Synthetic observations never authorize a real-world claim.

## Prospective real study
Freeze the use case, units, primary endpoint, sample, queries, surfaces, timestamps, location/language, citation definition, missingness and statistical plan before observation. Power the study against a meaningful effect, accounting for shared domains/pages and queries. Randomize comparable pages or clusters to control and intervention; prevent leakage and document indexing and retrieval conditions. Use blinded annotation and independent replication. Assess natural discovery separately from controlled retrieval with explicit target URLs. Use suitable clustered inference and uncertainty intervals rather than mechanically applying the toy test.

A secondary comparison could hold visible content fixed and vary valid corresponding JSON-LD, with its own prespecified endpoint and multiplicity plan. Do not equate citation presence with recommendation or traffic. Do not assert a general effect from a single provider, domain or observation wave.

## Evidence contract
Preserve original observation or permissible receipt, query ID, page version, intervention, engine/configuration, timestamps, missingness, hash and provenance. Use independently verified semantic annotations. The example.org JSON-LD namespace is provisional teaching vocabulary. The v0.2 Lean export contains the actual paired Boolean observations. The kernel checks the recomputed counts, exact binomial tail fraction, positive-direction threshold and claim policy against browser results. It does not establish whether the empirical observations or simulated design flags are true, or whether the statistical model is appropriate.
