# Winxp 3D Pinball Remake

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A focused remake of the `3D Pinball: Space Cadet` game area, built on top of a Next.js 16 + React 19 + TypeScript scaffold.

This repository is intentionally public-facing, but it does **not** yet contain the finished game-area implementation. At the moment it serves as the project base for the remake effort, together with visual references, design notes, and implementation plans for the first playable milestone.

![Current visual reference](docs/design-references/space-cadet-current-viewport.png)

## Project Goal

The target is the `Space Cadet` game area only, not the entire source website.

- Recreate the visible title block, shell, and controls area around the game surface
- Follow a `shell + embedded playable game` direction for the first milestone
- Keep the codebase ready for a future upgrade to a more self-contained runtime
- Preserve enough research context for collaborators to continue implementation cleanly

## Current Status

The repository is currently in the planning and setup phase.

- The public repository scaffold is in place
- Visual reference assets have been captured under `docs/design-references/`
- Design and implementation planning documents have been written under `docs/superpowers/`
- The homepage in `src/app/page.tsx` is still the original template placeholder

If you run the app today, expect a scaffolded Next.js project plus project documentation, not a finished playable remake.

## First Milestone Scope

The agreed first milestone is intentionally narrow:

- Game area only
- Desktop-first layout with practical mobile fallback
- Rebuilt title, shell, and supporting UI around the play surface
- Embedded playable game approach for the initial version

Out of scope for the current phase:

- Rebuilding the full original website
- Reimplementing the Space Cadet engine locally
- Shipping a fully polished production release before the shell exists

## Repository Contents

The most useful files for continuing the project are:

- `docs/design-references/space-cadet-current-viewport.png` for the existing desktop reference
- `docs/design-references/space-cadet-mobile-390.png` for the mobile reference capture
- `docs/superpowers/specs/2026-05-02-space-cadet-game-area-design.md` for the latest game-area design direction
- `docs/superpowers/plans/2026-05-02-space-cadet-game-area-implementation.md` for the implementation breakdown
- `docs/research/INSPECTION_GUIDE.md` for the inspection workflow
- `AGENTS.md` for project-wide agent rules and workflow constraints

## Prerequisites

- Node.js `>= 24`
- npm compatible with the Node.js 24 toolchain used by this project

## Tech Stack

- Next.js 16
- React 19
- TypeScript with strict mode
- Tailwind CSS v4
- shadcn/ui

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Commands

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run check
```

## Repository Structure

```text
src/
  app/               # Next.js app router entry
  components/        # Reusable UI and feature components
  hooks/             # Custom hooks
  lib/               # Shared utilities
  types/             # Shared TypeScript types
public/
  images/            # Visual assets
  videos/            # Video assets
  seo/               # SEO-related static files
docs/
  research/          # Inspection notes and source analysis
  design-references/ # Visual references and screenshots
  superpowers/       # Design specs and implementation plans
scripts/             # Project maintenance scripts
```

## Roadmap

- Replace the placeholder homepage with the first Space Cadet game-area shell
- Add embed loading, error, and fullscreen states
- Recreate the supporting controls and hint content below the game
- Improve public presentation with implementation screenshots once the shell is built
- Evaluate whether the playable surface should remain embedded or move to a locally hosted version later

## Safety Notes

- Local-only files such as `.env*`, private keys, personal tokens, and machine-specific secrets must stay out of version control
- The project started from a website cloning template, but this README now describes the actual remake target and the repository's current state

If you edit project instructions or the cross-platform skill sources, regenerate derived files with:

```bash
bash scripts/sync-agent-rules.sh
node scripts/sync-skills.mjs
```

## License

MIT
