# Cron System — AI Bloomberg

## Active Jobs

| Job | ID | Schedule | Role |
|-----|-----|----------|------|
| ai-bloomberg-worker | b6522b96b46e | **every 5m** | Codes 1 task, verifies build+lint, git commits |
| ai-bloomberg-reviewer | a14c2cd5e4a3 | **every 10m** | Reviews coded tasks, pass/fail verdict |
| ai-bloomberg-auditor | 6abbf3111020 | **every 15m** | Proactive quality audit (cycles: data, components, UI, errors, perf, features) |
| ai-bloomberg-monitor | 08c0df29ea6a | **every 10m** | Active supervisor: fix, rollback, auto-discover |
| ai-bloomberg-reporter | 464e23bfbf71 | every 30m | Progress report, completion notice |
| ai-bloomberg-compress | b55b57637522 | every 30m | State cleanup + build verification |
| security-quickwins | d202c9b8cb97 | every 120m | Phase S1: rel=noopener, DOMParser, CSP headers, sourcemaps |
| security-input-validation | 4a1cd880e407 | every 120m | Phase S2: sanitize queries, validate API responses, localStorage |
| security-external-resources | 55675c719a40 | every 120m | Phase S3: SRI, safeFetch, CSP for external resources |
| security-data-protection | 0de94cad9f8e | every 120m | Phase S4: quota mgmt, encrypt localStorage, cache invalidation |
| security-advanced | 11c8b379fcf6 | every 120m | Phase S5: rate limiting, error boundaries, SECURITY.md |

## Flow

```
Worker (tiap 5m):
  Read state → pick LOWEST phase pending task → code → lint → build → git commit → mark "coded"

Reviewer (tiap 10m):
  Read coded task → review code quality → pass/fail verdict

Auditor (tiap 15m):
  Deep quality audit — cycles through 6 areas per run

Monitor (tiap 10m):
  Diagnose: build? lint? stall? fail loop?
  Fix: rollback (git revert), take over coding, take over review

Reporter (tiap 30m):
  Generate progress report → write LAST_REPORT.md
  If 100% done → completion notice with celebration

Compress (tiap 30m):
  Archive old logs → verify build → git status
```

## Safety Mechanisms

| Mechanism | How |
|-----------|-----|
| Build gate | Worker MUST pass `npm run lint` + `npm run build` before marking coded |
| Git commit per task | One commit per task = surgical rollback capability |
| Auto-rollback | Monitor runs `git revert HEAD` if build breaks |
| Phase ordering | Worker only codes lowest-phase pending tasks |
| Fail loop detection | Monitor takes over after 2 review failures |
| Stall detection | Monitor takes over if no progress in 15 min |
| Auto-discovery | Monitor adds new tasks when all 22 are done |
| Completion notice | Reporter celebrates when 100% done |

## State Files

| File | Purpose | Updated by |
|------|---------|-----------|
| `.hermes/PROGRESS.json` | Master state: tasks, status, logs | Worker, Reviewer, Reporter, Monitor |
| `.hermes/LAST_CHANGE.md` | What was coded last | Worker |
| `.hermes/LAST_REVIEW.md` | Review verdict + notes | Reviewer |
| `.hermes/LAST_REPORT.md` | Progress report | Reporter |
| `.hermes/MAINTENANCE.md` | Maintenance log | Compress |
| `.hermes/MONITOR.md` | Health check + actions taken | Monitor |
| `.hermes/PLAN.md` | Overall improvement plan | Read-only |
| `.hermes/REVIEW_CHECKLIST.md` | Review criteria | Read-only |
| `.hermes/ARCHIVE_LOG.md` | Old log entries | Compress, Reporter |
| `.hermes/BUILD_ERRORS.md` | Build failure log | Monitor |

## Task Status Flow

```
pending → coded → reviewed (pass) → done
pending → coded → reviewed (fail) → pending (retry)
pending → coded → reviewed (fail x2) → monitor takes over
pending → blocked (can't complete, needs human)
done → reverted (build broke, git revert)
```

## How to Check Progress

```
cronjob(action='list')
read_file("C:/Users/yasin/ai-bloomberg/.hermes/LAST_REPORT.md")
read_file("C:/Users/yasin/ai-bloomberg/.hermes/MONITOR.md")
read_file("C:/Users/yasin/ai-bloomberg/.hermes/PROGRESS.json")
```

## How to Pause/Resume

```
cronjob(action='pause', job_id='b6522b96b46e')   # pause worker
cronjob(action='resume', job_id='b6522b96b46e')  # resume worker
```

## Emergency

1. Build broken → Monitor auto-reverts via `git revert HEAD`
2. All agents stuck → Pause all, fix manually, resume
3. Token budget exhausted → Pause all jobs, resume when ready

## IMPORTANT: DO NOT DELETE JOBS WITHOUT EXPLICIT USER CONFIRMATION
User saying "udah beres" = asking why still running, NOT asking to delete.
Always PAUSE first. Only DELETE when user explicitly says "hapus"/"remove"/"delete".
