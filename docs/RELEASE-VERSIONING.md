# Release versioning

The production application follows Semantic Versioning and displays its deployed version in the footer and Gameplay Settings.

- The first managed release is `v1.0.0`.
- Every successful GitHub Pages production release increments the minor version and resets patch to zero: `v1.1.0`, `v1.2.0`, and so on.
- Release tags and GitHub Releases are created only after the validated artifact has deployed successfully.
- A failed validation or deployment does not consume a version number.
- Azure remains manual-only. Its deployment workflow reads the latest successful release tag and embeds that same version.

The package version is the initial version baseline. Production version numbers are derived from Git tags so parallel feature branches do not compete to update version metadata.
