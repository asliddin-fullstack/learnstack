# Architecture and decisions

How Route Map is put together, and why. Each decision lists the alternative that was rejected and the trade-off accepted.

## System

```mermaid
flowchart LR
  subgraph Browser
    UI[Next.js pages<br/>static HTML + React]
    IF[Sandboxed iframe<br/>runs learner code + tests]
  end
  subgraph Vercel
    CDN[(CDN: 1,700+ pre-rendered pages)]
    RW[/api/* rewrite/]
  end
  subgraph Render
    API[Express API<br/>stateless]
  end
  DB[(Postgres<br/>Supabase)]
  C[content/ MDX<br/>source of truth]

  C -- build time --> CDN
  C -- loaded at startup --> API
  UI --> CDN
  UI -- fetch /api --> RW --> API --> DB
  UI <-- postMessage --> IF
```

- **content/** holds every lesson as an MDX file with YAML frontmatter (quiz, tasks, flashcards), plus `courses.json` for the route. It is a workspace package used by both apps, so the web and the API can never disagree about a lesson.
- **web/** is Next.js 16 (App Router). Every lesson page, in three languages, is rendered at build time, so reading costs the API nothing.
- **api/** is Express 5 + Prisma 7 on Postgres. It owns everything that must not be trusted to the browser: sessions, progress, XP, quiz scoring and spaced-repetition schedules.

## Data model

| Table | What it records | Key constraint |
|---|---|---|
| `User` | Google identity, XP, coins, streak | `googleId` unique |
| `LessonProgress` | a completed lesson | unique (user, lesson): completing twice is a no-op |
| `QuizResult` | best score and attempt count per quiz | unique (user, lesson) |
| `TaskPass` | a passed code task, with the passing code | unique (user, task) |
| `CardReview` | SM-2 state per flashcard: ease, interval, due date | unique (user, card) |
| `Activity` | XP per local calendar day (heatmap, streaks) | unique (user, day) |
| `UserBadge`, `UserItem` | badges earned, shop items owned | unique (user, key) |

Lessons are not in the database. Rows refer to them by stable string ids (`css/box-model`, `css/box-model#0` for a card), so content ships with a deploy and needs no migration. If a lesson is removed, its old rows are skipped, not crashed on (tested).

## Decisions

### 1. Content as files, not a CMS or database
**Chosen:** MDX files in git, validated by `scripts/check-content.mjs` in CI.
**Rejected:** a headless CMS or lesson tables.
**Why:** lessons get code review, diffs and history, they're typed end to end, and pages can be pre-rendered. **Cost:** changing content needs a deploy; the API loads it once at startup.

### 2. Quiz answers never reach the browser
The page gets questions and options only (`publicLesson()` strips `answer`). Each pick is checked by `POST /quiz/:course/:lesson/check`, and the final submit is scored on the server. XP is given only on the first attempt, so retrying until perfect isn't a way to farm XP. Options are shuffled on the client per attempt, but picks are sent as the original indices, so the API knows nothing about the shuffle. The end-of-course review quiz reuses the same per-question check.

### 3. Code tasks run in a sandboxed iframe, in the learner's browser
**Chosen:** `sandbox="allow-scripts"` iframe with no origin; tests are function bodies run inside it and the results are posted back.
**Rejected:** running learner code on the server. Node's `vm` is not a security boundary, and a real sandbox (a headless browser per submission) is too heavy for the hosting budget.
**Python and SQL use the same iframe.** For Python, the iframe loads Pyodide (CPython in WebAssembly) from a CDN, runs `main.py`, then runs the Python tests in the same namespace. For SQL, it loads sql.js (SQLite in WebAssembly) and builds a fresh in-memory database from the task's hidden setup script on every run. This was chosen over a hosted Python or Postgres runner for the same reason as above: the code runs only on the learner's machine, so a bad query or an endless loop costs the server nothing. The cost is a download on the first Python run of about 12 MB, which the browser then caches, and SQLite's dialect instead of Postgres's.
**Trade-off:** a pass is reported by the browser. Two guards limit faking. A "pass" sent with the untouched starter code is rejected (every starter is verified to fail). The passing code is stored, so `scripts/audit-task-passes.mjs` can re-run passes in headless Chrome offline. Good enough for XP; not for certificates.

### 4. Spaced repetition with SM-2
Flashcards and missed quiz questions go into one review queue scheduled with SM-2 (`api/src/services/srs.ts`, unit tested). "Again" brings a card back in 10 minutes; good answers grow the interval by the card's ease factor. A missed quiz question becomes a card with the right answer and its explanation on the back.

### 5. Streaks in the learner's time zone
The browser sends its local date (`X-Local-Date`), and activity is stored per local day. A learner in Tashkent studying at 01:00 doesn't break their streak because the server runs in UTC. The header is ignored unless it is within one day of the server's date, so it can't be used for "streak time travel".

### 6. Translations as overlays
`lesson.ru.mdx` / `lesson.uz.mdx` hold text only. They are merged onto the English lesson item by item, while code, tests and answer keys always come from English. A missing translation falls back to English with a notice. `check:translations` fails CI if a translation's sections, code blocks or item counts drift from the English.

### 7. Auth and request safety
- Google Sign-In (ID token verified on the server) and a signed, `httpOnly`, `SameSite=Lax` session cookie.
- The web app proxies `/api/*`, so the cookie is first-party.
- CSRF: state-changing requests must be `application/json`, which a cross-site form cannot send without a CORS preflight the API never approves.
- Rate limits per account (not per IP, since classrooms share one), plus a stricter limit on auth.
- Every body is validated with zod.

### 8. Observability
- Structured JSON logs, one line per request.
- Every request carries an id (kept from `X-Request-Id`, otherwise new). It is echoed in the response and included in error logs and in 500 bodies, so a user's bug report can be matched to a log line.
- `/api/health` is liveness (used by Render, so a slow database never restarts the process). `/api/health/ready` checks the database with a 2-second timeout, for uptime monitors.

## Scaling notes
- Reads are static files on a CDN. The API is stateless, so it scales horizontally behind a load balancer.
- Keep `instances × DB_POOL_MAX` under the database connection limit.
- The first thing to change under real load is the free Render plan's cold start, not the code.
