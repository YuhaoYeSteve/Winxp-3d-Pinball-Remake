# README And Safe Publish Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the template README with a project-specific showcase README, verify no obvious secrets are present, and push the project to the public GitHub repository safely.

**Architecture:** Keep the change surface narrow: rewrite only `README.md`, leave app code untouched, and gate the first public push behind a focused secret scan plus Git status review. Use existing repository metadata and current design docs to keep the README accurate and aligned with project scope.

**Tech Stack:** Markdown, Git, GitHub, Next.js 16, React 19, TypeScript, Tailwind CSS v4

---

## File Map

- Modify: `/Users/bytedance/Desktop/我的坚果云/AI coding/Trae/3D_Pinball_clone/README.md` - replace template-oriented content with project-specific showcase copy
- Review: `/Users/bytedance/Desktop/我的坚果云/AI coding/Trae/3D_Pinball_clone/.gitignore` - confirm local env and common secret files stay excluded
- Reference: `/Users/bytedance/Desktop/我的坚果云/AI coding/Trae/3D_Pinball_clone/docs/superpowers/specs/2026-04-29-space-cadet-game-shell-design.md` - keep README scope and roadmap aligned with the agreed design

### Task 1: Rewrite Public README

**Files:**
- Modify: `/Users/bytedance/Desktop/我的坚果云/AI coding/Trae/3D_Pinball_clone/README.md`
- Reference: `/Users/bytedance/Desktop/我的坚果云/AI coding/Trae/3D_Pinball_clone/docs/superpowers/specs/2026-04-29-space-cadet-game-shell-design.md`

- [ ] **Step 1: Replace the existing template title and introduction**

```md
# Winxp 3D Pinball Remake

A focused remake of the `3D Pinball: Space Cadet` game area, built with Next.js. This project currently follows the "shell + embedded playable game" approach: recreate the visible game container and surrounding UI while keeping the game itself playable inside the page.
```

- [ ] **Step 2: Add a showcase-oriented overview and project scope**

```md
## Overview

- Recreates the game area rather than the entire source website
- Prioritizes visual fidelity for the title block, shell, and controls area
- Uses an embedded playable game for the first public version
- Keeps the codebase ready for a later local-hosted game runtime

## Current Scope

This repository is intentionally focused on the game experience only:

- `Game Area / Shell + Embedded Game`
- Desktop-first layout with a practical mobile fallback
- Reusable structure for future upgrades
```

- [ ] **Step 3: Add setup, commands, and roadmap sections**

```md
## Tech Stack

- Next.js 16
- React 19
- TypeScript (strict)
- Tailwind CSS v4
- shadcn/ui

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

## Available Commands

```bash
npm run dev
npm run build
npm run lint
npm run typecheck
npm run check
```

## Roadmap

- Finalize the game shell UI
- Improve embed loading and fallback states
- Expand controls/help content
- Explore replacing the external embed with a locally hosted build
```

- [ ] **Step 4: Add public-repo safety and status notes**

```md
## Repository Safety

Local environment files such as `.env`, `.env.local`, and other machine-specific configuration are excluded from version control. This repository is intended to stay safe for public GitHub publishing.

## Status

This project is in active setup and first-implementation phase. The repository is being prepared for its first public push with a project-specific README and a pre-push secret scan.
```

- [ ] **Step 5: Verify the rendered markdown reads cleanly**

Run: open the edited `README.md` in the editor preview
Expected: headings, lists, and fenced code blocks render correctly with no leftover template branding

- [ ] **Step 6: Commit**

```bash
git add README.md
git commit -m "docs: rewrite project README"
```

### Task 2: Run Pre-Push Secret Scan

**Files:**
- Review: `/Users/bytedance/Desktop/我的坚果云/AI coding/Trae/3D_Pinball_clone/.gitignore`
- Review: working tree under `/Users/bytedance/Desktop/我的坚果云/AI coding/Trae/3D_Pinball_clone`

- [ ] **Step 1: Confirm `.gitignore` blocks common env files**

```gitignore
.env
.env.local
.env.development.local
.env.test.local
.env.production.local
```

- [ ] **Step 2: Search for likely secret markers in the working tree**

```bash
python3 - <<'PY'
from pathlib import Path
import re

root = Path(".")
skip_dirs = {".git", "node_modules", ".next", "dist", "build"}
patterns = [
    re.compile(r"api[_-]?key", re.I),
    re.compile(r"client[_-]?secret", re.I),
    re.compile(r"access[_-]?key", re.I),
    re.compile(r"secret", re.I),
    re.compile(r"token", re.I),
    re.compile(r"-----BEGIN (RSA|EC|DSA|OPENSSH|PGP) PRIVATE KEY-----"),
]

for path in root.rglob("*"):
    if any(part in skip_dirs for part in path.parts):
        continue
    if not path.is_file():
        continue
    try:
        text = path.read_text(errors="ignore")
    except Exception:
        continue
    for idx, line in enumerate(text.splitlines(), start=1):
        if any(pattern.search(line) for pattern in patterns):
            print(f"{path}:{idx}:{line[:200]}")
PY
```

Expected: either no matches or only benign template/config text that can be reviewed manually before push

- [ ] **Step 3: Review any matches and exclude unsafe files if needed**

```bash
git status --short
```

Expected: only intentional project files are present for the initial push; no `.env*`, private keys, or personal machine secrets appear

- [ ] **Step 4: Commit**

```bash
git add .gitignore
git commit -m "chore: verify public push safety"
```

### Task 3: Push Initial Public Repository State

**Files:**
- Review: full working tree under `/Users/bytedance/Desktop/我的坚果云/AI coding/Trae/3D_Pinball_clone`

- [ ] **Step 1: Stage the intended project files**

```bash
git add .
git status --short
```

Expected: staged files reflect the intended repository contents and do not include secrets or local env files

- [ ] **Step 2: Create the initial commit if none exists yet**

```bash
git commit -m "chore: initial project import"
```

Expected: Git creates the first commit successfully, or reports there is nothing new because earlier commits already covered the same files

- [ ] **Step 3: Ensure the remote points at the public repository**

```bash
git remote add origin https://github.com/YuhaoYeSteve/Winxp-3d-Pinball-Remake.git
git remote -v
```

Expected: `origin` resolves to `YuhaoYeSteve/Winxp-3d-Pinball-Remake`

- [ ] **Step 4: Push to GitHub**

```bash
git branch -M main
git push -u origin main
```

Expected: remote `main` is created or updated successfully

- [ ] **Step 5: Verify the repository is published**

Run: open `https://github.com/YuhaoYeSteve/Winxp-3d-Pinball-Remake`
Expected: GitHub shows the rewritten `README.md` and the initial project files
