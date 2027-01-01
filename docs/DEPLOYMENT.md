# Deployment notes

## GitHub Pages (current public deployment)

The default Vite base path remains `/solitaire-collection/`. The existing GitHub Actions workflow builds and deploys the `dist` directory to GitHub Pages.

## Azure Static Web Apps

The app is a static client-side React application and does not require an application server or database for gameplay.

1. Connect this repository to an Azure Static Web App and select the React/Vite preset (or configure a custom build).
2. Use `npm ci` as the build command and `npm run build` as the build script.
3. Set the app location to `/`, API location to blank, and output location to `dist`.
4. Set the build environment variable `VITE_BASE_PATH=/`. This switches Vite asset URLs from the GitHub Pages repository subpath to the Azure site root. The default remains unchanged for GitHub Pages.
5. Keep `staticwebapp.config.json` at the repository root so Azure applies SPA fallback and response headers.
6. Verify the deployed root page, direct refresh, PWA installation, privacy notice, and offline return visit.

No Azure API or database is required. Do not configure an API location unless a future, explicitly approved feature genuinely needs a server.

## Before enabling advertising or analytics

No advertising or analytics scripts are included in this phase. Before adding a provider, review its current publisher terms, privacy disclosures, consent requirements for the regions served, and performance impact. Keep ad placements clearly separate from game controls and gameplay. Do not load advertising or analytics until the required disclosures and consent experience are in place.

## Launch checklist

- Confirm the canonical domain and update canonical, Open Graph, robots and sitemap URLs if the production domain changes.
- Add a real owner contact route to the privacy notice before a commercial launch.
- Review privacy and consumer-law requirements for the jurisdictions in which the site will be offered.
- Test keyboard and screen-reader access, mobile layouts, browser storage recovery, PWA updates and offline behavior on production hosting.
- Measure Core Web Vitals with real production traffic before making performance claims.
