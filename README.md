# Solitaire Collection

A React 19 + TypeScript + Vite solitaire suite featuring multiple game variants, pointer drag-and-drop, keyboard shortcuts, customizable felt and card-back themes, game statistics, and a hybrid MP3 + Web Audio synthesizer sound engine.

## Features

- **Multiple solitaire variants:** Switch between games from the lobby modal, including column-based layouts and pyramid/bowling solitaire (`ColumnBoard`, `BowlingBoard`).
- **Responsive controls:** Pointer drag-and-drop with a floating multi-card drag overlay (`usePointerDrag`), click-to-select, undo history, legal-move hints, and auto-complete (double-click or keyboard shortcut on eligible column games).
- **Themes & persistence:** Felt and card-back themes persisted in `localStorage` (`solitaire-felt`, `solitaire-back`), plus statistics tracking, daily challenge streaks, and reset controls.
- **Daily challenge:** A date-seeded FreeCell deal shared by all visitors for each UTC date, with local completion history and streak achievements.
- **Personal collection:** Favorite games and a recently played filter, stored privately in the current browser.
- **Installable offline app:** PWA manifest, branded icon, and a service worker that caches the app shell and loaded assets for offline return visits.
- **Modals & HUD:** Top bar with live moves/timer (or bowling frame/ball/score), rules modal, out-of-moves modal, victory modal, and theme selector.
- **Audio engine (`src/audio.ts`):** Auto-discovers MP3 tracks from `src/assets/audio/*.mp3` via Vite's `import.meta.glob`, falls back to a Web Audio Gymnopédie-inspired synth progression if MP3 playback fails, provides synthesized card slide/snap SFX, and supports master mute (`toggleMute()`) alongside independent music and SFX toggles.

## Project Structure

- `src/App.tsx` — Top-level shell, theme loading, modal orchestration, hint timer, keyboard wiring, and drag overlay
- `src/audio.ts` — Singleton `soundEngine`, `DEFAULT_MUSIC_PLAYLIST`, `HTMLAudioElement` playback, Web Audio fallback, SFX, and master mute
- `src/components/TopBar.tsx` — Header controls and game/bowling telemetry
- `src/components/board/ColumnBoard.tsx` — Multi-column tableau/foundation/stock/row board rendering
- `src/components/bowling/BowlingBoard.tsx` — Pyramid/bowling solitaire board and roll controls
- `src/components/card/Card.tsx` — Card face and card-back rendering
- `src/components/modals/` — Lobby, Rules, Out-of-Moves, and Victory modals
- `src/components/ThemeModal.tsx` — Felt and card-back theme picker
- `src/hooks/` — Solitaire engine, pointer drag, and keyboard shortcut hooks
- `src/games/` — Game definitions and custom rules (such as bowling solitaire)
- `src/assets/audio/` — MP3 tracks bundled/discovered at build time
- `vite.config.ts` — Vite configuration (`@vitejs/plugin-react`, `@tailwindcss/vite`)

## Game guides

- Browse the [14 solitaire rules and strategy guides](guides/index.html) for objectives and beginner tips.
- Each guide links back to the playable collection; exact variant rules remain available in the in-game Rules panel.

## Install and offline play

On supported browsers, use the browser's Install App option to add the collection to your home screen or desktop. After the first successful online load, the service worker caches the app shell and visited game assets so the collection can reopen offline. Game progress, statistics, favorites, and recent games remain local to that browser; they are not synchronized between devices.

## Getting Started

```bash
npm install
npm run dev


## Privacy and deployment

- Read the [privacy notice](public/privacy.html) for the browser-local data model.
- See [deployment notes](docs/DEPLOYMENT.md) for the current GitHub Pages setup and Azure Static Web Apps configuration.
- The application is client-side only; no game API or database is required.
