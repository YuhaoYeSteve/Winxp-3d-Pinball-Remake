# Winxp 3D Pinball Remake

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

A focused remake of the `3D Pinball: Space Cadet` game area, built with Next.js. This repository is aimed at public showcase first, while still keeping enough context for collaborators to continue the clone cleanly.

Current status: the repository is public-ready, but the actual in-browser experience is still at a scaffold stage rather than a finished playable remake.

![Current visual reference](docs/design-references/space-cadet-current-viewport.png)

## Overview

This project targets the game experience only, not the entire source website.

- Recreates the visible game-area shell around `3D Pinball: Space Cadet`
- Follows a `shell + embedded playable game` direction for the first version
- Uses the existing Next.js 16 + TypeScript + Tailwind CSS v4 stack as the delivery base
- Keeps the structure ready for a future upgrade to a more self-contained runtime
- Current state: research and setup are complete enough to publish the repository, but the playable shell itself is not finished yet
- Not in scope right now: rebuilding the full original website or reimplementing the game engine locally

## Current Status

The repository is currently in the research and setup stage, with the public repository prepared before the first full game-shell milestone.

- Source inspection and design docs are in place
- The public README has been rewritten for project-specific presentation
- The actual page implementation is still a placeholder and has not reached the playable shell stage yet

If you open the app today, you should expect a scaffolded project rather than a finished remake.

## Current Scope

The agreed first milestone is intentionally narrow:

- Game area only
- Desktop-first layout with practical mobile fallback
- Rebuilt title, shell, and supporting UI around the play surface
- Embedded playable game approach for the initial public version

Out of scope for the current phase:

- Rebuilding the full original website
- Reimplementing the Space Cadet engine locally
- Shipping a fully polished production release before the shell is complete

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
  app/              # Next.js app router entry
  components/       # Reusable UI and feature components
  hooks/            # Custom hooks
  lib/              # Shared utilities
  types/            # Shared TypeScript types
public/
  images/           # Visual assets
  videos/           # Video assets
  seo/              # SEO-related static files
docs/
  research/         # Inspection notes and source analysis
  design-references/ # Visual references and screenshots
  superpowers/      # Design specs and implementation plans
scripts/            # Project maintenance scripts
```

## Collaboration Notes

If you want to continue implementation, these are the most useful project references:

- `docs/superpowers/specs/2026-04-29-space-cadet-game-shell-design.md` for the agreed shell scope
- `docs/superpowers/specs/2026-04-29-readme-and-safe-publish-design.md` for public-facing repository positioning
- `docs/research/INSPECTION_GUIDE.md` for the inspection workflow
- `AGENTS.md` for project-wide agent rules and workflow constraints

If you edit project instructions or the cross-platform skill sources, regenerate derived files with:

```bash
bash scripts/sync-agent-rules.sh
node scripts/sync-skills.mjs
```

## Roadmap

- Build the first visual pass of the Space Cadet game shell
- Add embed loading, error, and fullscreen states
- Recreate supporting controls and hint content below the game
- Improve public presentation with real progress screenshots once the shell is implemented
- Evaluate whether the playable surface should remain embedded or move to a locally hosted version later

## Notes

- This repository is prepared for public visibility, and local-only files such as `.env*`, private keys, personal tokens, and machine-specific secrets must stay out of version control
- The project started from a website cloning template, but this README now describes the actual remake target and current scope

## License

MIT
