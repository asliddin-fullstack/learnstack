# Route Map — learn full-stack development

A learning app built from `Full-Stack Syllabus.md`, extended since: 45 courses, 402 lessons in six tracks — Frontend (HTML, CSS, Git…), Backend (starting with the command line), Fullstack & production (deploy, containers & cloud, DSA, system design, product), Software engineering (how computers work — starting with how IT works —, patterns, testing & TDD, clean code, concurrency, security, process), AI engineering (LLM apps, AI in production) and ML engineering (math, data analysis, classical ML, deep learning, MLOps). Each lesson has a plain-language explanation, a real-life analogy, code tasks you run in the browser, a quiz, and flashcards with spaced repetition. You also earn XP, streaks and badges.

The **HTML, CSS, Git & GitHub, Tailwind, Figma, JavaScript, TypeScript, React, Next.js, React Native, Command line, Node.js, Express, SQL, MongoDB, Auth, APIs & testing, NestJS, Real-time, Supabase, Bots, Python, FastAPI, Django, Deploy & hosting, Containers & cloud, Production, Data structures & algorithms, System design, Product & launch, Senior skills, How computers work, Design patterns, Testing & TDD, Clean code & refactoring, Concurrency, Security engineering, Software process, Math for ML, Data analysis, Classical ML, Deep learning, AI engineering and AI in production** courses are written, in English, Russian and Uzbek. The remaining lessons are outlines built from the syllabus (topics + recall card), ready to be written.

```
content/   lessons as MDX files (the source of truth) + courses.json
api/       Express 5 + Prisma 7 + PostgreSQL — auth, progress, XP, quiz scoring, flashcards
web/       Next.js 16 (App Router) — every lesson page is pre-rendered at build time
scripts/   syllabus importer, content checker, task verifier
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

```bash
npm test                 # API (auth, XP-once, quiz scoring, SM-2, streaks) + web (sandbox) tests
npm run check:content    # every lesson's frontmatter: quiz answers, tasks have tests + solutions, cards
npm run verify:tasks     # writes scripts/out/verify-tasks.html — open it in a browser:
                         # every task's solution must pass its tests and every starter must fail one
```

## Writing a lesson

Replace a stub in `content/courses/<course>/<lesson>.mdx`. The written CSS lessons are good templates. The frontmatter holds `tasks` (starter code, `solution`, `tests`), `quiz` (with `answer` index and `explain`), `cards` and `takeaways`. In the body, use `<Analogy title="…">`, `<Note>`, `<Warning>`, `<Layers items={[…]} />` and `<Preview html={`…`} css={`…`} />`.

A task test is the body of a function that runs inside the preview iframe. It gets `$` (querySelector), `$$` (querySelectorAll as an array), `css(selector, property)` (computed style) and `logs` (console output), and must return true to pass.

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

- **Task passes are self-reported.** Tests run in the learner's browser, so someone determined could fake a pass for 15 XP. Quiz answers are scored on the server.
- **An infinite loop in a learner's JavaScript can freeze the tab.** The checks time out after 4 seconds, but the iframe shares the page's thread.
