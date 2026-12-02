# repo-workflow

Set up a safe Git workflow for the repository: `main` for production, `development` as the default branch, every change through issue + PR, then a CI and (later) tag-driven deploy.
Plan agreed with the user on 2026-12-02. CI (S6) waits for the user's go-ahead after the research summary; deploy (S7) comes with the first deploy.

## Specs

- S1 Branches. User: "vamos a utilizar 'main' siempre para produccion cuando hagamos el primer deploy, pero luego quiero que tengamos una rama 'development' que va a ser la rama default para desarrollo".
- S2 No direct pushes. User: "No quiero que se pueda hacer push directo a main, ni tampoco a development." No bypass actors, including the owner.
- S3 Issue + PR. User: "siempre vamos a tener que trabajar haciendo issue + PR a esa rama" and "un PR siempre tiene que estar acompañado de un issue." Enforced by the required check `pr-policy`: the PR body must reference an open issue of this repository with a closing keyword (`Closes #N`, `Fixes #N`, `Resolves #N`). The release PR (development → main) also needs its own release issue (user decision, 2026-12-02).
- S4 Releases. User: "Cuando querramos sacar una nueva version en proudccion vamos a tener que hacer un merge de development a main, indicar un nuevo tag y recien ahi se va a hacer el deploy en el cloud server." PRs into `main` must come from `development` of this repository.
- S5 Merge methods (user decision, 2026-12-02): squash into `development`, merge commit into `main`. No required approvals ("No, por ahora trabajo solo").
- S6 CI (pending). User: "quiero que armemos un CI que va a tener que correr cada vez que se haga un PR y luego cuando se mergee, igual esto que te digo quiero que antes lo investiguemos a ver si no es redundante hacer 2 corridas de ci sobre lo mismo o si lo mejor es tratar de hacer algun sistema de recibo que me permita mergear si es que no sambio ese recibo que aprobo el CI." Proposed design: full CI on the PR with strict up-to-date branches; a receipt keyed by the Git tree hash; the post-merge run and the release only verify the receipt and run the full CI when it is missing.
- S7 Deploy (pending, first deploy): tag on `main` triggers the deploy; protect release tags.

## Tasks

- T1 S1-S2 Audit history and make the repo public (GitHub Free blocks rulesets on private repos). Inline. Done (gitleaks: 24 commits, no leaks).
- T2 S1, S5 Create `development`, make it default, merge settings, read-only Actions token, fork approval. Inline. Done.
- T3 S3-S4 `pr-policy` check (script + tests + workflow), PR and issue templates, CONTRIBUTING. Inline. Done: commit 57c2276 (PR #3, issue #2).
- T4 S2-S5 Rulesets for `development` and `main` with the required check; verify with throwaway PRs and direct pushes. Inline. Done: rulesets 28596764 (`development`) and 28596768 (`main`); evidence in L5.
- T5 S6 CI with tree-hash receipts. Waits for the user.
- T6 S7 Tag-driven deploy and tag protection. Waits for the first deploy.

## Log

- L1 User (2026-12-02): "Quiero que terminemos de armar un poco el entorno que vamos a usar para desarrollar, mas que nada como vamos a configurar el repositorio par aque tengamos un workflow seguro y todo el temario. Lo que vamos a hacer es que la idea va a ser que vamos a utilizar 'main' siempre para produccion cuando hagamos el primer deploy, pero luego quiero que tengamos una rama 'development' que va a ser la rama default para desarrollo y siempre vamos a tener que trabajar haciendo issue + PR a esa rama. Cuando querramos sacar una nueva version en proudccion vamos a tener que hacer un merge de development a main, indicar un nuevo tag y recien ahi se va a hacer el deploy en el cloud server. Esto ultimo es lo ultimoq ue vamos a configurar cuando decidamos hacer el primer deploy. No quiero que se pueda hacer push directo a main, ni tampoco a development. Ademas un PR siempre tiene que estar acompañado de un issue. Primero vamos a ir con estas configuraciones. Luego quiero que armemos un CI que va a tener que correr cada vez que se haga un PR y luego cuando se mergee, igual esto que te digo quiero que antes lo investiguemos a ver si no es redundante hacer 2 corridas de ci sobre lo mismo o si lo mejor es tratar de hacer algun sistema de recibo que me permita mergear si es que no sambio ese recibo que aprobo el CI."
- L2 Evidence: the repo was private on GitHub Free; `GET /rulesets` and `GET /branches/main/protection` answered 403 "Upgrade to GitHub Pro or make this repository public to enable this feature." Merge queue is unavailable for repos owned by personal accounts.
- L3 User decisions: make the repo public; release PRs need a release issue; squash into `development`, merge commit into `main`; no required approvals. Author email stays in history ("Dejamos ese mail total es mi proyecto").
- L4 Design: `pr-policy` runs on `pull_request_target` so the rules come from the base branch and a PR cannot change the check that judges it; it never checks out PR code. `main` does not require up-to-date branches: it only receives `development`, so the merge tree equals `development`'s tree, and requiring it would force back-merges of every release merge commit.
- L5 Verification (2026-12-02), against GitHub: direct push to `development` and `main` rejected (GH013); deleting `main` rejected (GH013) and `development` refused as default branch; PR #5 without issue failed `pr-policy` and stayed BLOCKED, `gh pr merge --admin` did not merge it; editing its body to `Closes #4` re-ran the check, which passed (CLEAN); merge commit into `development` rejected ("Merge commits are not allowed on this repository"); PR #6 from `test/policy-check` into `main` failed with "A main solo se mergea desde development". Throwaway PRs #5, #6 and issue #4 were closed. Bootstrap: PR #3 merged before the rulesets existed (base had no workflow yet), then `main` was fast-forwarded to `development` (57c2276).
