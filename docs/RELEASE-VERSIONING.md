# Release versioning

The production application follows Semantic Versioning (SemVer), using `MAJOR.MINOR.PATCH`, and displays its deployed version in the footer and Gameplay Settings.

- **MAJOR**: breaking changes or incompatible product redesigns (for example, `1.4.2` → `2.0.0`).
- **MINOR**: new features and meaningful backwards-compatible improvements (for example, `1.4.2` → `1.5.0`).
- **PATCH**: bug fixes and small backwards-compatible corrections (for example, `1.4.2` → `1.4.3`).
- The first managed production release establishes the baseline at `v1.0.0`.

## Commit classification

GitHub Pages release automation classifies commits since the latest successful release tag using Conventional Commits:

- `feat:` → MINOR.
- `fix:`, `perf:`, or `revert:` → PATCH.
- A breaking-change marker (`feat!:`, another `type!:`, or a `BREAKING CHANGE:` footer) → MAJOR.
- Documentation, chores, tests, and other changes without a release-impacting type do not consume a version number. The site may still be deployed with the latest version displayed.

When multiple change types are present, the highest SemVer impact wins: MAJOR over MINOR over PATCH. A breaking change always takes precedence.

## Release safeguards

- The next version is calculated from commits since the latest published SemVer tag; versions are not incremented merely because another deployment occurred.
- Validation and the GitHub Pages deployment must both succeed before a Git tag and GitHub Release are published.
- A failed validation or deployment does not consume a version number.
- Azure remains manual-only. Its deployment workflow reads the latest published release tag and embeds that same version.
- The package version is the initial baseline; release versions are derived from Git tags so parallel feature branches do not compete to update version metadata.
