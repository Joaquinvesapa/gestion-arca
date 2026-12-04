# stacked-prs

Evaluate GitHub's native stacked pull requests (GA 2026-10-06) for chained PRs into `development`, against our rulesets, `pr-policy` and the CI receipts.
Test first, report, and only then decide whether to change CONTRIBUTING.md and AGENTS.md. This file is itself delivered through a 3-layer test stack.

## Specs

- S1 Question. User: "cuando hacemos PR's encadenadas tenemos por ahi 6 o 7 PR's y son muchos CI que correr. Eso esta bien? Deberia ser asi? podemos investigar que mejores practicas hay para esto?"
- S2 Order. User: "no tendrias que probar y vemos que se hace?" Docs change only after the test and the user's decision.
- S3 Verify. User: "estaria bueno verificar lo que falta verificar". Open points:
  - S3a `ci` and `pr-policy` (`pull_request_target`) run and pass on mid-stack PRs whose base is another branch.
  - S3b After merging part of the stack and then the rest (squash, strict up-to-date, linear history), the push run on `development` verifies the receipt or falls back to full CI, and never fails.
  - S3c Auto-merge on a stack is available or not.

## Tasks

- T1 S3 Build a 3-layer stack into `development` (this file), link it with `gh stack link`, and watch `ci` and `pr-policy` on every layer. Inline.
- T2 S3b Merge only the bottom layer, watch the automatic rebase, the reruns and the push run; then merge the remaining two together and watch the push run again. Inline.
- T3 S3c Try auto-merge on the stack. Inline.
- T4 S1-S2 Report the results to the user; update CONTRIBUTING.md and AGENTS.md only if the user adopts stacks.

## Log

- L1 User, 2026-12-04: "Quiero analizar un poco como manejos el workflow para cuando tenemos que hacer el CI, porque nosotros definimos que cada PR tiene que tener el CI en verde par apoder mergearlo y todo eso, pero lo que pasa es que cuando hacemos PR's encadenadas tenemos por ahi 6 o 7 PR's y son muchos CI que correr. Eso esta bien? Deberia ser asi? podemos investigar que mejores practicas hay para esto? no me des la razon, busca informacion bien"
- L2 Research, 2026-12-04: today each chained PR gets one full CI run (about 2 minutes, free on a public repo) and push runs reuse the receipt; upstack PRs get no CI until retargeted, so failures show up late and merges are serialized (#80-#84: 5 PRs in 18 minutes). Merge queue is not available (repo owned by a personal account). Native stacked PRs run CI on every layer as if it targeted `development` and merge a contiguous group in one operation.
- L3 User, 2026-12-04: "Para como probarias y actualizarias ya el contributing y agents, no tendrias que probar y vemos que se hace? no entendi. Ademas estaria bueno verificar lo que falta verificar"
