# AI Bloomberg — Agent Instructions

You are working on **AI Bloomberg**, a real-time AI news dashboard built with React 19 + Vite 8 + Tailwind 3.

## What This Project Is

A Bloomberg Terminal-style web dashboard for AI & Web3 news. Professional, data-rich, but with **friendly modern UI** — NOT a raw terminal look. Think Bloomberg quality data + Stripe/Linear quality design. Target audience: AI researchers, Web3 builders, crypto investors, tech professionals.

## News Focus

Core topics (must always have coverage):
- **AI & AI Agents** — LLMs, autonomous agents, coding assistants, AGI developments
- **Web3 & Blockchain** — DeFi, NFTs, L1/L2 chains, crypto markets, DAOs
- **AI x Web3 intersection** — AI trading, on-chain AI, decentralized compute, token-gated AI
- **Tech Industry** — Big tech AI moves, startup funding, open source models

Secondary topics (include when relevant):
- Robotics, autonomous systems, embodied AI
- AI regulation, policy, ethics
- Developer tools, frameworks, infrastructure
- Quantum computing (when AI-related)

## Design Language

- **Theme**: Dark mode primary (slate-950 bg, cyan-500 accents), light mode support
- **Font**: Inter for UI, JetBrains Mono for data/numbers
- **Aesthetic**: Bloomberg data density + Stripe polish + Linear minimalism
- **NOT**: raw terminal look, monospace everywhere, hacker aesthetic
- **YES**: clean cards, smooth animations, glass effects, gradients, readable typography, whitespace
- **Data-rich but scannable**: numbers prominent, colors meaningful, hierarchy clear
- **Mobile-friendly**: must work beautifully on phones, not just desktop

## Project Structure

```
src/
  components/     — React components (one per file)
  hooks/          — Custom React hooks
  utils/          — Pure utility functions (search, data extraction)
  lib/            — Shared modules (to be created during refactor)
  App.jsx         — Main app shell
  index.css       — Global styles + animations
```

## Key Principles

1. **Data quality is #1** — Sources must be trusted and up-to-date. No dead endpoints.
2. **Performance matters** — This is a real-time dashboard. Fast load, smooth animations.
3. **Mobile-first responsive** — Must work on phones. Sidebars need mobile alternatives.
4. **Error resilience** — One broken source shouldn't crash the app. Error boundaries everywhere.
5. **No unnecessary deps** — Prefer native browser APIs over libraries. Keep bundle small.

## State Management

- All state in `.hermes/PROGRESS.json` — read before every task, update after.
- Task status flow: `pending` → `coded` → `reviewed` (pass/fail)
- Log every action with timestamp.
- Write summaries to `.hermes/LAST_CHANGE.md` and `.hermes/LAST_REVIEW.md`.

## When Coding

- Read the FULL file before editing. Understand context.
- Use `patch` for targeted edits, `write_file` only for new files.
- Verify syntax is valid after changes.
- Don't break imports. Check that all referenced files exist.
- Follow existing code patterns (component structure, hook patterns, Tailwind usage).
- Be thorough but focused — ONE task per run.

## Source Trust Tiers

```
Tier 1 🟢 Direct API:    Hacker News Algolia, ArXiv API, GitHub API, HuggingFace, CoinGecko
Tier 2 🔵 Verified RSS:  MIT Tech Review, TechCrunch, The Verge, Ars Technica, VentureBeat
Tier 3 🟡 Third-party:   Google News (via proxy), Reddit (via proxy)
Tier 4 🔴 Dead/Removed:  Nitter.net, rss2json (fallback only)
```

## DO NOT

- Do NOT add TypeScript (project uses plain JS/JSX)
- Do NOT change the build system (Vite 8 is fine)
- Do NOT add heavy dependencies (chart libs, state management libs) without justification
- Do NOT refactor things unrelated to the current task
- Do NOT skip the state file update step
- Do NOT mark a task done if you haven't verified the code is syntactically valid

## Cron Workflow

Each cron run:
1. Read `.hermes/PROGRESS.json` → find next pending task (LOWEST phase first)
2. Read target files → understand current code
3. Make changes → focused, one task
4. **Verify** → `npm run lint` + `npm run build` MUST pass
5. **Git commit** → one commit per task: `git commit -m "feat: [task-id] — description"`
6. Update `PROGRESS.json` → mark coded, add log with commit hash
7. Write `.hermes/LAST_CHANGE.md` → summary of what changed

## Phase Order (MUST respect)

```
Phase 1 (Data Sources) → Phase 2 (Architecture) → Phase 3 (Performance) → Phase 4 (UI/UX) → Phase 5 (Features)
```

Never skip to a higher phase while a lower phase has pending tasks.

## Rollback

If a change breaks the build and can't be fixed:
```bash
git revert HEAD --no-edit
```
Then mark the task as "pending" with log entry explaining the revert.

## Token Efficiency (MANDATORY)

Setiap agent run pakai token. Hemat = project jalan lebih lama.

### Caveman Mode — ALWAYS ON
Respond ultra-terse. Drop articles, filler, pleasantries. Fragments OK.
Pattern: `[thing] [action] [reason]. [next step].`
Technical terms exact. Code unchanged. Error strings verbatim.
Language: Indonesian caveman (kamu/saya, bukan lo/gue).

### rtk — Use for ALL CLI commands
Prefix CLI commands dengan `rtk`:
```
rtk git status
rtk git log --oneline
rtk git diff
rtk git add -A
rtk git commit -m "..."
rtk npm run lint
rtk npm run build   ← kalau fail, jalankan TANPA rtk untuk full error
```

### Token Budget
- Reports max 300 words
- Don't dump full file contents in logs — summarize
- Don't repeat state file in response — just changes
