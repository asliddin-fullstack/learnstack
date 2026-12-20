# Route Map: a learning platform for full-stack, AI and ML engineering

[![CI](https://github.com/asliddin-fullstack/learnstack/actions/workflows/ci.yml/badge.svg)](https://github.com/asliddin-fullstack/learnstack/actions/workflows/ci.yml)

**Live:** https://learnstack-three.vercel.app · **Architecture and decisions:** [docs/architecture.md](docs/architecture.md)

![Landing page](docs/screenshots/home.png)

| Lesson | Code task, checked in the browser |
|---|---|
| ![Lesson page](docs/screenshots/lesson.png) | ![Code task with passing checks](docs/screenshots/task.png) |
| **Quiz, checked by the API** | **Dashboard** |
| ![Quiz feedback](docs/screenshots/quiz.png) | ![Dashboard](docs/screenshots/dashboard.png) |
| **Python task, running in the browser (Pyodide)** | **SQL task on a throwaway SQLite database** |
| ![Python task with passing checks](docs/screenshots/python-task.png) | ![SQL task with a result table](docs/screenshots/sql-task.png) |


A full-stack TypeScript app that takes a learner from their first HTML tag to system design, ML and LLM apps: **53 courses, 464 lessons, in English, Russian and Uzbek**. Each lesson has an explanation, a quiz and flashcards scheduled with spaced repetition. 144 lessons also have code tasks in JavaScript, Python or SQL, which run and are checked in the browser.

## Why I built it

I wanted one place to learn the whole path to a middle engineer, from HTML to system design and ML, in my own languages. Most good material is English-only, and very little of it exists in Uzbek. So I built it as a real product, not a tutorial project: I designed the data model, the API and the security rules, set up CI and the deploys, and decided what each course has to cover.

I used Claude Code as a pair programmer, for most of the lesson text and for a lot of the code. Because of that, I put my effort into checks that don't depend on trusting it. Every task is verified in headless Chrome. Every quiz answer is validated. The translations are checked against the English structure. All of it runs in CI on every push.

## What's interesting here

- **Lessons are public; an account saves progress.** Anyone can read every lesson, run its tasks and take its quiz, and the pages are listed in a sitemap for search engines. Signing in is needed only to save progress, earn XP and use review, the dashboard, the shop and the profile. One rule in `web/src/lib/access.ts` decides which pages need an account, for both the server-side redirect and the app, so a paid plan can plug in at the same place.
- **Quiz answers never reach the browser.** Pages carry questions only. Each pick is checked by the API, options are shuffled per attempt, and XP is given only once. Missed questions turn into review flashcards.
- **Spaced repetition (SM-2)** for flashcards and missed questions, with streaks counted in the learner's own time zone.
- **Three runtimes in one sandboxed iframe, with no code-execution server.**
  - **HTML/CSS/JS and React** run as a normal page.
  - **Python** runs on Pyodide, CPython compiled to WebAssembly.
  - **SQL** runs on sql.js, SQLite in WebAssembly. Each run starts from a fresh in-memory database built by a hidden setup script.

  The iframe has no origin, so learner code can't touch the app's cookies, storage or page. Every task's starter code is verified to fail its checks and its solution to pass, in headless Chrome.
- **Content as code.** Lessons are MDX files shared by the web app and the API. Translations are overlays on the English lesson, and CI checks that they keep the same structure.
- **1,700+ pages pre-rendered** at build time; the stateless API only handles progress.
- **Production basics:** Google sign-in with an httpOnly session cookie, a CSRF guard, per-account rate limits, zod validation on every body, structured logs with request ids, and liveness/readiness checks.

## Stack

| | |
|---|---|
| Web | Next.js 16 (App Router), React 19, Tailwind CSS 4, TanStack Query, CodeMirror |
| API | Node 24, Express 5, Prisma 7, PostgreSQL (Supabase), zod |
| Tests | Vitest, Supertest, Testing Library + jsdom, headless Chrome for task verification |
| Ops | Vercel (web), Render (API), GitHub Actions (CI) |

```
content/   lessons as MDX files (the source of truth) + courses.json
api/       Express API: auth, progress, XP, quiz scoring, spaced repetition
web/       Next.js app: every lesson page pre-rendered at build time
scripts/   content and translation checks, task verifiers, pass audit
docs/      architecture and design decisions
```

## Run it locally

Needs Node 22+.

```bash
npm install
```

**1. Database.** Pick one of these:
- **Supabase (recommended):** create a project (region: Central EU / Frankfurt), then Connect → **Session pooler** URI. Fill in your database password. The session pooler works over IPv4, which Render needs; the direct connection is IPv6-only.
- **No account:** `npm run db:dev`. This starts a local Postgres and prints its URL. It accepts only one connection, so also set `DB_POOL_MAX=1`.

**2. Google sign-in.** Google Cloud Console → APIs & Services → Credentials → *Create OAuth client ID* → *Web application*.
- Authorized JavaScript origins: `http://localhost:3000` (add your production domain later).
- Copy the Client ID. You don't need a client secret.

**3. Env files.**

```bash
cp api/.env.example api/.env          # DATABASE_URL, JWT_SECRET, GOOGLE_CLIENT_ID
cp web/.env.example web/.env.local    # NEXT_PUBLIC_GOOGLE_CLIENT_ID (same ID)
```

Generate the JWT secret with: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`

To try the app without Google, set `DEV_LOGIN=true` (api) and `NEXT_PUBLIC_DEV_LOGIN=true` (web). This adds a "Dev login" button. It never works when `NODE_ENV=production`.

**4. Create the tables and start.**

```bash
npm run db:migrate -w api   # first time, and after schema changes
npm run dev                 # api on :4000, web on http://localhost:3000
```

The web app proxies `/api/*` to the API, so the session cookie is first-party.

## Checks

CI runs all of these on every push (`.github/workflows/ci.yml`).

```bash
npm test                    # API: auth, XP-once, quiz scoring, SM-2, streaks, health. Web: quiz flow, sandbox, tracks
npm run check:content       # every lesson's frontmatter: quiz answers, tasks have tests + solutions, cards
npm run check:translations  # ru/uz files keep the English structure (sections, code blocks, quiz/cards)
npm run verify:headless     # headless Chrome: every starter fails its checks, every solution passes
npm run verify:tasks        # same, as an HTML page with one iframe per run (open it in a browser)
```

## Writing a lesson

Replace a stub in `content/courses/<course>/<lesson>.mdx`. The written CSS lessons are good templates. The frontmatter holds `tasks` (starter code, `solution`, `tests`), `quiz` (with `answer` index and `explain`), `cards` and `takeaways`. In the body, use `<Analogy title="…">`, `<Note>`, `<Warning>`, `<Layers items={[…]} />` and `<Preview html={`…`} css={`…`} />`.

A task test is the body of a function that runs inside the preview iframe. It gets `$` (querySelector), `$$` (querySelectorAll as an array), `css(selector, property)` (computed style) and `logs` (console output), and must return true to pass.

- **Python tasks** set `python: true` and give the starter as `py`. The tests are Python, and each one passes if it doesn't raise. They run after `main.py` in the same namespace, so they can call the learner's functions. `_stdout` holds everything printed.
- **SQL tasks** set `sqlite: true` and give the starter as `sql`, plus a hidden `db` setup script. The tests are JavaScript with `rows` (the last result set, as objects) and `query(sql)`, which runs against the database after the learner's query.

After editing: `npm run check:content`, then `npm run verify:tasks`. Restart the API, because it loads content once at startup.

## Languages (English, Russian, Uzbek)

- **URLs:** English pages keep their URLs (`/learn/...`). Russian and Uzbek are under `/ru/...` and `/uz/...`. All pages live in `web/src/app/[lang]/`, and `next.config.ts` maps unprefixed URLs to `/en`.
- **Interface text:** `web/src/i18n/{en,ru,uz}.ts`. `ru` and `uz` are typed against `en`, so a missing key is a type error.
- **Lesson translations:** `content/courses/<course>/<lesson>.ru.mdx` and `.uz.mdx`. They hold text only: `title`, `summary`, `takeaways`, the body, `quiz` (`q`, `options`, `explain`), `tasks` (`title`, `prompt`, `tests` as a list of test names) and `cards` (`q`, `a`). Items are matched to the English lesson by position. Code, tests and answer keys always come from the English file. A lesson without a translation shows the English text with a notice.
- **Navigation titles:** `content/i18n/{ru,uz}.json` translates course and lesson titles, so menus are localized before a lesson body is.
- `npm run check:content` checks that each translation has the same shape as its English lesson and reports how much is translated.

## Deploy

| Part | Where | Notes |
|---|---|---|
| Database | Supabase | Session pooler URI in `DATABASE_URL`. Migrations run automatically in the Render build. |
| API | Render | `render.yaml` blueprint: New → Blueprint → this repo. Render asks for `DATABASE_URL` and `GOOGLE_CLIENT_ID` and generates `JWT_SECRET`. |
| Web | Vercel | Root directory `web`. Set `API_URL` (the Render URL) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. |

Add the production web domain to the Google client's authorized origins.

**Capacity.** Lesson pages are static files on a CDN, so reading costs the API nothing. The API is stateless. Requests are small indexed queries on a pooled connection, and the rate limit is 600 requests / 5 min per user. One small instance handles several hundred active users comfortably: locally, one dev-mode process served about 2,800 req/s. Add instances behind a load balancer if needed. Keep `instances × DB_POOL_MAX` under the database's connection limit.

## Known limits

- **Task passes are reported by the browser.** A pass sent with unchanged starter code is rejected, and `scripts/audit-task-passes.mjs` re-runs stored passes offline in headless Chrome. Running learners' code on the server would need a real sandboxed browser per submission; see [decision 3](docs/architecture.md#3-code-tasks-run-in-a-sandboxed-iframe-in-the-learners-browser).
- **An infinite loop in a learner's JavaScript can freeze the tab.** The checks time out after 4 seconds (15 s for SQL, 45 s for Python, which downloads its runtime of about 12 MB on the first run), but the iframe shares the page's thread.
- **SQL tasks run on SQLite, while the course teaches Postgres.** The tasks stick to syntax the two share. Postgres-only features such as `SERIAL`, `JSONB` or `ILIKE` fail in a task.
- **MongoDB, Django, FastAPI and Java/Spring have no runnable tasks.** They would need a server-side runner.
- **Cold starts.** The API runs on Render's free plan, which sleeps after 15 idle minutes (about a minute to wake). To prevent that, the API pings its own public URL every 14 minutes (`api/src/lib/keepAwake.ts`). One always-on service fits in the free plan's 750 hours a month. If it does fall asleep anyway (for example during Render maintenance), the next visitor wakes it slowly once, and the pings start again.
