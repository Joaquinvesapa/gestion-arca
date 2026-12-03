# How we work in the repo

## Branches

| Branch        | Purpose                                      | How code gets in                          |
| ------------- | -------------------------------------------- | ----------------------------------------- |
| `development` | Default branch. Day-to-day integration.      | PR from a working branch, with squash.    |
| `main`        | Production. Every `vX.Y.Z` tag is a version. | PR from `development`, with merge commit. |

Nobody can push directly, force push or delete `development` or `main`, not even
the repo owner. Everything goes through a PR.

## Change flow

1. **Issue.** Create an issue (feature or bug) that says what needs to be achieved.
2. **Branch.** From an up-to-date `development`:
   `git switch development && git pull && git switch -c feat/<something>`.
   Prefixes: `feat/`, `fix/`, `chore/`, `docs/`, `refactor/`.
3. **Commits.** Conventional Commits, description in English, imperative mood,
   lowercase, no trailing period, no emojis (e.g. `feat(app): add client login form`).
4. **PR to `development`.** The description must contain `Closes #<issue>` (the
   template already includes it). The PR title is the commit message that ends
   up in `development`, so it also follows the commit rule above.
5. **Checks.** The PR can only be merged with the required checks green and the
   branch up to date with `development` (_Update branch_ button if it fell behind).
6. **Merge.** Squash. The branch is deleted automatically and the issue closes
   automatically.

## Releases

1. Create an issue with the **Release** template (`release: vX.Y.Z`).
2. Open a PR `development` → `main` with `Closes #<release issue>`.
3. Merge it with a **merge commit** (not squash: this keeps `main` and `development` from diverging).
4. Create the `vX.Y.Z` tag on that merge commit. Deploy by tag is set up with
   the first deploy.
5. Close the release issue by hand: PRs to `main` do not close issues
   automatically, because GitHub only does that on the default branch.

## Required checks

- **`pr-policy`** (`.github/workflows/pr-policy.yml`): the PR must close an open
  issue of this repo (`Closes`, `Fixes` or `Resolves #N`, on the same line;
  references inside code or HTML comments do not count). Only `development` can
  go into `main`, and the issue must have the `release` label. It runs on
  `pull_request_target`: the rules are taken from the target branch, so a PR
  cannot change the version of the check that evaluates it. If a PR adds another
  job named `pr-policy`, it does not bypass the check: GitHub requires every run
  with that name to pass (verified). If you edit the PR description, the check
  reruns by itself; closing the issue afterwards does not rerun it. Tests:
  `pnpm test:github`.
- **`ci`** (`.github/workflows/ci.yml`): format, lint, typecheck, tests, tests
  of the `.github` scripts, and build. On every PR to `development` it runs in
  full, on the code as it would look once merged. On push runs (after a merge)
  the job is named `ci (push)`: this way a push to `development` cannot satisfy
  the `ci` check of the release PR, which points to the same commit.

### CI receipts

Every passing `ci` run uploads a **receipt** (artifact `ci-receipt`): the hash
of the Git _tree_ that was tested (`git rev-parse HEAD^{tree}`, the fingerprint
of the exact content), the commit, the event, the PR and the run. It exists so
CI does not run twice on the same code:

- **After the merge to `development` or `main`:** the run finds the PR that
  produced the commit, the green `ci` run of that PR's last head, and its
  receipt. It computes the merged commit's tree and requires it to be **equal**
  to the receipt's (and the run, PR and head to match). If it matches, it
  finishes in seconds; if the receipt is missing or does not match, it runs the
  full CI.
- **On the release PR (`development` → `main`):** it looks for the receipt of
  the green `development` run for that commit and compares it the same way.
  Since `main` only receives `development`, the tree is the same. If that run is
  still in progress (for example, because something entered `development` while
  the release PR was open), it waits up to 10 minutes before running the full CI.

The receipt is not looked up by its hash: it is reached through the commit's
origin and then compared. Script and tests: `.github/scripts/ci-receipt.mjs`.
Limit: a PR that modifies `ci.yml` or the `.github` scripts changes its own CI;
that is reviewed in the diff like any other change.

## Repo configuration (reference)

Lives in GitHub, not in the code. If it has to be redone:

- Public repo (rulesets on private repos require GitHub Pro).
- Default branch `development`. Squash merge and merge commit enabled; rebase
  disabled. Auto-merge and _Update branch_ enabled. Delete branches on merge.
- Actions: `GITHUB_TOKEN` read-only by default; PRs from forks need approval to
  run workflows.
- Rulesets `development` and `main`, no bypass: block deletion and force push,
  require a PR and the `pr-policy` and `ci` checks (from the GitHub Actions
  app). `development`: squash only, linear history and branch up to date.
  `main`: merge commit only; does not require an up-to-date branch because it
  only receives `development`.
