# CI/CD release process

The production release path is intentionally controlled and repeatable.

## Standard change workflow

1. Create a dedicated feature or fix branch from the latest `main`. Never implement routine fixes or features directly on `main`.
2. Validate the branch with the same quality gates used by pull requests: lint, unit tests, production build, compressed initial asset budget, and Playwright tests across Chromium, Firefox, and WebKit.
3. Open a pull request only after branch validation is green. The pull-request workflow repeats the full validation against the proposed change.
4. Merge only when the exact PR head SHA has all required checks green and GitHub reports the PR mergeable. Use the expected head SHA when merging.
5. A push to `main` starts the GitHub Pages production workflow. It reruns all quality gates on the exact main commit, creates the Pages artifact only after validation passes, and deploys that artifact only after the validation job succeeds.
6. Verify the Pages deployment run and deployed commit before calling the release live.

## Hosting targets

- **GitHub Pages:** automatic after a push to `main`, gated by the full validation job.
- **Azure Static Web Apps production:** manual only. Run the workflow named **Azure Static Web Apps - Manual Production Deployment** using `workflow_dispatch` on the `main` branch. It repeats all quality gates before deploying.
- Azure PR preview deployments are intentionally disabled to avoid automatic Azure deployments on every PR update.

## Failure and recovery rules

- A red, pending, skipped-required, or ambiguous validation result blocks merge/deployment.
- Fix failures on the existing feature/fix branch, push the correction, and wait for fresh checks on the new exact head SHA.
- Never bypass a failing test or deploy a different commit from the one validated.
- GitHub Pages deployments are serialized and never cancel an active production deployment.
- If a deployment fails, inspect the failing job and logs, fix the cause through a new branch and PR, then let the normal release path run again. For an urgent rollback, revert the faulty merge through a dedicated revert branch and PR; do not force-push `main`.
- Azure production deployment is an explicit manual release and must be independently verified.

## Repository protection

The repository currently has no GitHub rulesets visible to this connection. The workflow gates and expected-head merge checks are active, but repository-level branch protection is a separate GitHub setting and should be enabled by an administrator: require pull requests for `main`, require the `validate` status check, require the branch to be up to date, and block force pushes/deletion. Do not select an unverified status-check name; confirm the check reported by GitHub Actions first.
