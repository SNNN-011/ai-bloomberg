# Cron System — AI Bloomberg

## Active Jobs

| Job | ID | Schedule | Role |
|-----|-----|----------|------|
| ai-bloomberg-worker | 6a9703efef7d | **every 5m** | Codes 1 task, verifies build+lint, git commits |
| ai-bloomberg-reviewer | 996eb1a93eb5 | **every 10m** | Reviews coded tasks, pass/fail verdict |
| ai-bloomberg-reporter | 141752833530 | every 30m | Progress report, completion notice |
| ai-bloomberg-compress | 1aea697aff84 | every 30m | State cleanup + build verification |
| ai-bloomberg-monitor | 0c68446d1ffb | **every 10m** | Active supervisor: fix, rollback, auto-discover |

## Flow

```
Worker (tiap 5m):
  Read state → pick LOWEST phase pending task → code → lint → build → git commit → mark "coded"

Reviewer (tiap 10m):
  Read coded task → review code quality → pass/fail verdict

Monitor (tiap 10m):
  Diagnose: build? lint? stall? fail loop?
  Fix: rollback (git revert), take over coding, take over review
  Discover: if all done, add new improvement tasks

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
cronjob(action='pause', job_id='6a9703efef7d')   # pause worker
cronjob(action='resume', job_id='6a9703efef7d')  # resume worker
```

## Emergency

1. Build broken → Monitor auto-reverts via `git revert HEAD`
2. All agents stuck → Pause all, fix manually, resume
3. Token budget exhausted → Pause all jobs, resume when ready
