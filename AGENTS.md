# AGENTS.md — Interview Hub Frontend

> Repository: `interview-hub-frontend` · Next.js App Router + TypeScript  
> Role: operating instructions for AI coding agents working **only** in this repository.  
> Product: a compact personal interview-preparation platform, **not** a documentation clone.

## 0. Read first / precedence

1. Read this file, then the task, then inspect the actual code and `git status` before changing anything.
2. When present, consult `docs/prd.md`, `docs/architecture.md`, `docs/implementation-plan.md`, `docs/api-contract.md`, and `docs/onboarding.md`. These are companion specifications, not substitutes for inspecting running code.
3. If a requirement conflicts with a newer explicit task, flag the conflict and propose the smallest safe resolution. Do **not** silently redesign the architecture.
4. Do not assume a file, npm script, API endpoint, or dependency exists because it is mentioned here. Inspect the repository before using it.
5. Preserve unrelated user changes. Never run destructive Git commands, mass rewrites, or force pushes without explicit permission.

## 1. Product goal and MVP boundaries

Help a developer **recall technical knowledge quickly**, self-assess it, review forgotten concepts, and view real progress.

MVP flow: **topic → question (answer hidden) → reveal Quick / Standard / Deep Dive → self-rating → review queue and statistics**.

Focus the pilot on 30–50 curated JavaScript / Event Loop / Promises questions. Other subjects follow the same model later.

**In MVP:** dashboard, tracks/topics, question view, daily review, basic statistics, readable code fences, documentation links, loading/empty/error states.

**Not in MVP unless explicitly requested:** complete quizzes, mock interviews, AI evaluation, Sprint, chat-import UI, PWA/offline sync, multi-user auth, code execution, CMS, RAG, vector databases.

Never invent mastery, readiness, attempts, reviews, or statistics to fill the UI. Clearly label fixture/demo data.

## 2. Repository ownership and service boundary

There are **two independent Git repositories**, not a monorepo:

- This repository: Next.js UI, routing, user interactions, accessibility, presentation and browser/server data fetching.
- `interview-hub-backend`: FastAPI, canonical Markdown/JSON content, domain rules, FSRS, PostgreSQL, import, assessments and analytics.

**Frontend must NOT:**

- read backend `content/` directly or duplicate questions in a production fixture;
- connect to PostgreSQL or implement FSRS/scheduling or assessment correctness rules;
- duplicate Python DTOs manually, hardcode authoritative review dates, or manipulate published question IDs;
- modify the backend repo as a side effect of a frontend task.

API base path is `/api/v1`. FastAPI-generated **OpenAPI is the single contract source of truth**. Wire JSON uses `camelCase`, timezone-aware ISO 8601 timestamps, and stable string question IDs.

## 3. Stack and code layout

Use **Next.js App Router, React, TypeScript strict, Tailwind CSS, shadcn/ui, TanStack Query**, and typed REST access generated from OpenAPI (`openapi-typescript` + `openapi-fetch` preferred). Use `react-markdown` + `remark-gfm` for content, Shiki (or equivalent) for display-only syntax highlighting. Tests: Vitest, React Testing Library, Playwright.

Follow **FSD-lite**, not a dogmatic feature-sliced implementation:

```text
src/
  app/                     # route segments, layout, providers, page composition
  widgets/                 # page-level composition
  features/                # user actions: answer-reveal, answer-depth, review-question
  entities/                # question/topic/review/statistics UI models
  shared/
    api/                   # typed client, server client, generated OpenAPI types
    ui/                    # reusable accessible primitives, Markdown renderer
    lib/ config/ types/    # generic utilities and configuration
  tests/
e2e/
docs/
```

Dependency direction: `app → widgets → features → entities → shared`. Higher layers can import lower layers; `shared` cannot import domain-specific upper layers. Do not import one feature directly into another feature; compose them in a widget/page. Avoid creating one-file abstractions or barrels without a concrete benefit.

Use Server Components for noninteractive initial view/data where appropriate. Use Client Components only where hooks/browser interactivity are required. Prefer URL search params for shareable filters. No global state library without evidence local state + TanStack Query cannot handle the requirement.

## 4. API integration contract

Backend MVP endpoints (check current OpenAPI; **do not assume unimplemented endpoints work**):

```text
GET  /api/v1/tracks
GET  /api/v1/topics
GET  /api/v1/topics/{slug}
GET  /api/v1/questions
GET  /api/v1/questions/{id}
GET  /api/v1/reviews/due
POST /api/v1/reviews/grade
GET  /api/v1/statistics/overview
```

`POST /api/v1/reviews/grade` accepts `{ questionId, rating, requestId }`, where `rating ∈ {again,hard,good,easy}` and `requestId` is a UUID. Create a **single requestId per intended grade action**; retries must reuse it. On success, invalidate/update relevant due queue, question state and statistics queries. On failure, retain the user's context and offer retry; do not pretend the review was saved.

- Keep a **pinned OpenAPI JSON snapshot** in this repository (proposed location: `contracts/openapi.json`) and generate `src/shared/api/generated/openapi.ts`. Treat generated files as read-only.
- On an API change, update the pinned snapshot from a **versioned backend artifact**, regenerate types, and run contract/codegen checks. Do not directly patch generated types or invent response fields.
- Normalize errors centrally. Backend error shape: `{ error: { code, message, details? }, requestId }`.
- For breaking changes, stop and request an explicitly coordinated migration/version change; no silent frontend-only workarounds.
- Never display quiz answer keys before submission (quizzes are later-phase features).

## 5. Configuration and data fetching

```dotenv
API_INTERNAL_URL=http://127.0.0.1:8000
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

- `API_INTERNAL_URL` may be used **only server-side**. `NEXT_PUBLIC_*` values are browser-visible: no secrets in them.
- Avoid unnecessary Next.js proxy Route Handlers in MVP; use the Backend API through a shared client. Revisit BFF/same-origin only in a documented ADR if auth/deployment requires it.
- Keep browser CORS compatible with the **backend allowlist**; do not solve CORS by using `*` with credentials.
- TanStack Query is for changing server data (review due, mutations, statistics). Keep reveal/depth selection in local component state.
- Be explicit about caching dynamic user data; do not cross-cache one user's reviews/statistics into another user's session when auth arrives.
- In local MVP one profile is configured by backend; don't invent frontend auth mechanisms.

## 6. UI and Markdown safety

- **Question is visible; answer is hidden until explicit reveal.** Quick / Standard / Deep Dive are independent answer sections; if Deep Dive is absent, show a sensible fallback instead of an empty tab.
- Self-rating is an estimate of recall, not an objective correct/incorrect result. Do not label it a verified knowledge score.
- Render Markdown as **untrusted display data**, even though it comes from Git: no MDX, `rehype-raw`, raw HTML execution, embedded scripts, iframe or executable code blocks.
- Reject unsafe link/image schemes (`javascript:`, `data:` etc.). Allow approved `https:` and, only if justified, `http:` hyperlinks; treat remote images as disabled unless explicitly designed/sanitized.
- Syntax highlighting and copy-to-clipboard are fine; **never execute** snippets or load arbitrary packages from question content.
- Provide readable code blocks, working keyboard navigation, semantic headings, accessible labels, visible focus, adequate contrast and mobile-friendly reading width.
- Implement real loading, empty, 404 and recoverable network-error views, including a useful `No reviews due` state.
- Ensure buttons, including reveal and grade, are not clickable during in-flight submission; preserve user input on errors.

## 7. Code quality and documentation

- Prefer small, explicit, testable components and functions. Name domain concepts precisely (`questionId`, `ReviewRating`, `dueAt`).
- TypeScript **strict**, no gratuitous `any`, no unvalidated casts, no duplicate hand-maintained OpenAPI DTOs.
- Keep route files thin: data setup and composition only. Move nontrivial feature behavior to `features/` and data mapping to the relevant entity/shared layer.
- Do not add a new dependency, global store, complex abstraction or architectural layer without explaining why the existing approach is insufficient.
- Comment **why**, not what the obvious JSX does. For nontrivial modules add a short responsibility/contract note or link to `docs/architecture.md`/an ADR. Update docs when UX flow, boundaries or API assumptions change.
- Keep scope narrow; fix root causes, not symptoms. Avoid drive-by refactors and formatting unrelated files.

## 8. Tests and checks

For behavior changes, add/update focused tests:

- question hidden until reveal; answer-depth selection;
- review grade payload and stable retry `requestId`;
- server-state invalidation after confirmed success;
- loading/empty/error/404 and API error mapping;
- Markdown XSS / unsafe URL rejection;
- critical responsive/keyboard behavior; one end-to-end flow for topic → reveal → rate → updated statistics.

After inspecting available scripts, run applicable checks (recommended script names, to be added during bootstrap):

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm build
pnpm test:e2e
```

Use the package manager and lockfile **actually present**. If bootstrapping a new project, prefer `pnpm` and commit its lockfile. Run only commands that exist; if a script is missing, say so rather than claiming it passed. Prefer mocks/contract fixtures to keep unit tests independent of the live backend. Verify generated OpenAPI types are in sync with the pinned snapshot as a CI gate.

## 9. Agent workflow and completion report

1. Inspect `git status`, files, related documentation, tests and the existing route/API patterns.
2. State a short implementation plan for nontrivial work, identifying contract implications.
3. Implement the **smallest vertical change** consistent with this document; do not start P1/P2 work casually.
4. Write or update tests and module documentation where relevant.
5. Run available focused checks and review your diff for accidental files, secrets and breaking contract changes.
6. Report: **changed files; behavior; tests actually run and outcomes; unrun checks/blockers; any backend/API follow-up**.

Never claim success for tests you did not run. Never modify `.env` secrets, delete data or use forceful Git operations without explicit authorization.

## 10. Non-negotiable definition of done

A feature is done only when its real API contract is respected, states are accessible and error-safe, behavior has appropriate tests, unrelated code is intact, and the completion report distinguishes verified work from assumptions. Optimistic UI must not misrepresent persisted study history.
