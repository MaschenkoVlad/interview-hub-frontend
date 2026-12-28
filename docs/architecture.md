# Interview Hub — Frontend Architecture Specification

> **Repository:** `interview-hub-frontend` (independent Git repository)  
> **Document version:** 1.0 · 2026-12-11  
> **Stack:** Next.js App Router · TypeScript · React · Tailwind CSS · shadcn/ui  
> **Related documents:** [PRD](prd.md) · `Backend Architecture Specification` (separate repository)

## 1. Purpose and responsibility boundary

Frontend is an independent application that **displays** educational content, orchestrates interactions, submits outcomes to the API, and presents real progress. It **must not** read backend repository files directly and **must not** calculate FSRS scheduling.

**Frontend owns:** routing, layout, UI components, answer-reveal state, filters/tabs, accessibility, Markdown rendering, transient optimistic states, and actionable error messages.

**Backend owns:** Markdown/JSON sources, knowledge index, authoritative quiz answers, FSRS, sessions, aggregate metrics, import, and business validation.

### Architectural principles

1. **Separate repositories:** no shared Git root, workspace, or runtime shared package.
2. **API-first:** FastAPI OpenAPI is the only contract source; TS types are generated.
3. **FSD-lite:** organize around entities and features without splitting every minor control into its own layer.
4. **Server Components by default** for static composition and initial data; Client Components for reveal, rating, quizzes, and interactive filters.
5. **No duplicated business rules in FE:** only presentation and UX transformations.
6. **Progressive complexity:** do not introduce a global state manager without a demonstrated need.

## 2. Technology decisions

| Concern | Choice | Rationale |
|---|---|---|
| Framework | Next.js App Router | Routing, layouts, SSR/RSC, optimized transitions |
| Language | TypeScript (`strict`) | Generated, strongly typed API models |
| Styling/UI | Tailwind CSS + shadcn/ui | Controlled design system and accessible primitives |
| Server state | TanStack Query | Due reviews, statistics, mutations, targeted cache invalidation |
| API client | `openapi-fetch` + `openapi-typescript`, or equivalent | Small strictly typed client generated from OpenAPI |
| Markdown | `react-markdown`, `remark-gfm` | Render plain Markdown, never executable HTML/MDX |
| Syntax highlighting | Shiki (or equivalent) | Display-only code formatting |
| Forms | React Hook Form + Zod when justified | Avoid unnecessary abstractions for simple inputs |
| Unit/components | Vitest + React Testing Library | Local logic and interactive components |
| E2E | Playwright | Critical end-to-end journey |
| Mocking | MSW or typed fixtures | Independent FE development without BE |
| Quality | ESLint, Prettier, strict TS | Automated CI gates |

Pin compatible dependency versions and a lockfile at bootstrap; do not leave unverified `latest` versions in CI or documentation.

## 3. Repository structure

```text
interview-hub-frontend/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── providers.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── tracks/page.tsx
│   │   ├── tracks/[slug]/page.tsx
│   │   ├── topics/[slug]/page.tsx
│   │   ├── questions/[id]/page.tsx
│   │   ├── review/page.tsx
│   │   ├── statistics/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── quiz/page.tsx                 # P1
│   │   ├── sprint/page.tsx               # P1
│   │   ├── imports/page.tsx              # P1
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   └── not-found.tsx
│   ├── widgets/
│   │   ├── app-shell/
│   │   ├── dashboard-summary/
│   │   └── topic-navigation/
│   ├── features/
│   │   ├── answer-reveal/
│   │   ├── answer-depth/
│   │   ├── review-question/
│   │   ├── filter-questions/
│   │   ├── run-quiz/                     # P1
│   │   └── build-sprint/                 # P1
│   ├── entities/
│   │   ├── question/
│   │   │   ├── ui/question-card.tsx
│   │   │   └── model/question.mapper.ts
│   │   ├── topic/
│   │   ├── review/
│   │   └── statistics/
│   ├── shared/
│   │   ├── api/
│   │   │   ├── client.ts
│   │   │   ├── server-client.ts
│   │   │   └── generated/openapi.ts      # generated; never hand-edit
│   │   ├── ui/
│   │   │   ├── button.tsx
│   │   │   └── markdown-renderer.tsx
│   │   ├── lib/
│   │   ├── config/
│   │   └── types/
│   └── tests/
│       └── fixtures/
├── e2e/
├── public/
├── docs/
│   ├── prd.md
│   ├── architecture.md
│   ├── implementation-plan.md
│   ├── api-contract.md
│   └── onboarding.md
├── contracts/openapi.json
├── scripts/
├── .github/workflows/ci.yml
├── AGENTS.md
├── .env.example
├── package.json
└── next.config.ts
```

This tree is a target organization, **not** a command to generate unused files during bootstrap.

### Layer rules

- `app`: routes, layouts, providers, and composition only; no FSRS calculations.
- `widgets`: screen-level composition of multiple features/entities.
- `features`: user actions such as reveal and grade submission.
- `entities`: domain presentation and typed mapping to UI view models.
- `shared`: design system, generic API primitives and utilities; never imports `features` or `entities`.
- Avoid direct `features/a` → `features/b` dependencies; compose through widgets/app where necessary.
- Avoid excessive barrel exports that obscure dependencies.

## 4. Routing, loading, and data flow

### Fetching strategy

- The first catalog screen may fetch data in a Server Component from the backend API; authentication is not needed for the local MVP.
- Interactive sessions (`/review`, later `/quiz`) use Client Components and TanStack Query mutations.
- **Do not add unnecessary Next.js Route Handlers as proxies** in MVP. Call backend REST directly where appropriate. If cookies, auth, or public deployment are added, record a separate ADR for a same-origin BFF/proxy.
- FastAPI must enforce a strict CORS origin allowlist for browser calls.
- Separate development `API_INTERNAL_URL` (Next.js server) from `NEXT_PUBLIC_API_BASE_URL` (browser); never leak private server environment values to the client.
- If multi-user support arrives, prevent SSR cache reuse across user profiles.

### Question → grade flow

```text
/topics/[slug] → GET /api/v1/questions?topic_id=...
    ↓
/questions/[id] → GET /api/v1/questions/{id}
    ↓
Reveal → local UI state (no API call)
    ↓
Review rating → POST /api/v1/reviews/grade
    ↓
Backend transaction + FSRS
    ↓
Confirmed success → invalidate/update reviews-due, statistics, question state
```

### Empty and failure states

- **Loading:** skeleton or explicitly named accessible progress indicator.
- **Empty due queue:** show “No reviews due today” and a link to independent study.
- **Network error:** offer Retry, keep the current question and selected answer until server confirmation.
- **Conflict/idempotency:** backend recognizes repeated `requestId`; FE must not create a second review event accidentally.
- **Unknown question:** show 404 state and return-to-catalog navigation.
- **Changed/retired content:** explain the archived question and follow a known alias/redirect if available.

### Implemented shell and foundational states (F-03)

`app/layout.tsx` composes the Server Component `widgets/app-shell/app-shell.tsx`.
It owns the topbar, desktop sidebar placement, breadcrumbs, and the single
focusable `main` landmark targeted by the skip link. Only pathname-aware
navigation and the mobile disclosure are Client Components. Mobile navigation
expands in document flow; Enter/Space toggle it, Escape closes it and restores
trigger focus. Following a link closes it without leaving focus in hidden content;
a pathname change also resets it during browser history navigation.

`/` redirects to `/dashboard`. F-03 introduced seven route placeholders. After
F-04, `/tracks` and `/topics/[slug]` fetch catalog data as described below;
after F-07, only `/settings` still
renders an explicitly unavailable state through `shared/ui/page-placeholder.tsx`,
with no fixture content, invented counts, or study controls. F-05 now checks question existence through the detail endpoint. Detail breadcrumbs use generic “Тема” / “Вопрос” labels and
link to the catalog; no topic relationship is inferred from a question ID.
Unknown URL patterns use `app/not-found.tsx`. P1 routes are absent from navigation.

`app/loading.tsx` provides a named status and decorative skeletons; animation runs
only when reduced motion is not requested. `app/error.tsx` provides a safe generic
message, a route retry and a return link while the shell remains available.
The pinned Next.js 16.5.3 `retry()` callback re-fetches and re-renders the segment;
the button is disabled during its transition. Errors from the root layout itself
remain outside this segment boundary. See the official
[error boundary contract](https://nextjs.org/docs/app/api-reference/file-conventions/error).

`shared/ui/inline-error.tsx` is the common persistent error pattern: an announced
message and an explicit Retry button disabled while pending. The caller owns
retry state and preserves any user context. Raw exception details are not shown.
The inline pattern is the chosen F-03 error feedback; no toast service/dependency
is needed for this stage. Loading/error components are verified with RTL; static
placeholder routes do not artificially delay or fail to demonstrate these states.

### Implemented catalog slice (F-04, mock-contract verification)

The two thin dynamic routes compose `widgets/catalog`. Server reads use the
existing server-only API factory with `no-store`; configuration and Backend are
not required at build time. `entities/topic` owns typed track/topic reads and
topic-link presentation. `entities/question` owns typed list reads, metadata
labels and summary cards. Models derive directly from generated OpenAPI types.
No schema, production content, new dependency, proxy, or Backend code is added.

`/tracks?track=<slug>` filters the returned topics by `Track.topicIds`. Selecting
a topic navigates to `/topics/[slug]`; the server resolves its API `topicId` and
requests questions. The topic route is the authoritative topic filter. The
client `features/filter-questions` form uses URL query parameters for priority,
difficulty, offset and limit, with explicit Apply/Reset. Local form drafts remain
until submission; a URL change remounts the form with the applied values, including
on back/forward. Filters reset the offset. Pagination uses response metadata and
preserves Backend ordering. Query bounds and provisional assumptions are detailed
in [api-contract.md](api-contract.md).

API failures remain inline through `shared/ui/retry-request.tsx`, which refreshes
the current server view and disables retry during its transition. Question-list
failures retain the filter controls and URL. Only topic-resource 404s invoke
Next.js `notFound`, with a topic-specific return-to-catalog view. Empty lists,
missing directions, out-of-range pages and disabled pagination have explicit
states; the existing loading boundary announces slow server reads.

Question links use API IDs and open the F-05 reader described below. Catalog
components do not implement answer, grading, history or remote mutation state.
Historical difficulty is omitted because the pinned contract has no such field.
Production never imports test fixtures. Playwright uses an isolated loopback
HTTP fixture server for RSC requests; passing these tests does not close G1 or
prove Backend compatibility/stable ordering/CORS.

### Implemented question reader (F-05, provisional contract)

The dynamic `/questions/[id]` route composes the server `widgets/question/question-reader`.
`entities/question/detail.ts` reads the generated detail endpoint without caching;
404 maps to a question-specific recovery page, other failures to in-place Retry.
Shared question metadata is used by both catalog cards and the reader. No topic
slug is guessed from `topicId`, and source references come only from the DTO.

The widget composes the independent client features `answer-reveal` and
`answer-depth`. Each owns local state; they do not import one another. Answers
are absent from the rendered DOM until reveal, and only the selected depth is
mounted. The reveal button retains focus. Tabs implement roving focus, arrows,
Home/End and named focusable panels. Missing/blank Deep Dive is omitted with a
short explanation; blank required sections offer another depth. Identity/revision
changes and full reloads reset reveal. F-05 itself added no storage, rating UI,
mutation, Query provider, progress calculation or mastery claim. F-06 adds grading below.

Markdown is prepared on the server and passed as React children across the
client boundaries. Reveal is a recall aid, **not a confidentiality boundary**:
answer content is available in the API/RSC payload, although not in the initial
visible/accessibility DOM. This must not be reused to protect future quiz keys.

`shared/ui/markdown-renderer.tsx` initially rendered only on the server; F-06 also
uses it for browser-fetched review questions. It contains no server configuration
or private data access. `react-markdown`
and `remark-gfm` render plain Markdown/GFM with `skipHtml`; no MDX/raw HTML plugin
or HTML-string injection is used. Both Markdown links and source references use
one policy: absolute HTTPS, no credentials, whitespace/control characters or
backslashes. Other schemes, relative URLs and protocol-relative links remain
plain text. External links visibly indicate a new tab and use `noopener noreferrer`.
All images are replaced by alt-text notices, so they make no remote requests.
Markdown headings are nested below the page/answer headings.

Shiki tokenizes only statically imported JavaScript, TypeScript and JSON grammars
in either rendering environment; unsupported fences fall back to plain text. JSX renders token text
and theme colors without `dangerouslySetInnerHTML`. Code regions and tables scroll
within the reading width and are keyboard focusable. The only code action is the
client clipboard button, with pending, success and recoverable failure feedback.
The three new pinned dependencies are required for Markdown/GFM parsing and
syntax highlighting; existing UI primitives do not supply those capabilities.
See the upstream [react-markdown security/API documentation](https://github.com/remarkjs/react-markdown)
and [Shiki synchronous API](https://shiki.style/guide/sync-usage).

The pinned DTO has only `quick`, `standard`, optional `deepDive`, metadata and
`sourceLinks`. Structured Code Examples, Pitfalls and Senior Notes remain blocked
on a versioned Backend artifact; no schema fields or Markdown-heading heuristics
are invented. Code fences within existing sections work. G1 and full G2 acceptance
remain open until B-04 and 3–5 published cards are available.

### Implemented daily review and grading (F-06, provisional contract)

`app/providers.tsx` creates a TanStack Query client per mounted application, never
a module-level server singleton. Catalog and standalone question reads remain
Server Components. `/review` composes the client `widgets/review/review-session`:
the due query owns server state, and Start captures the API's ordered queue for
this session. The local session snapshot prevents background refetches from
replacing an active question or losing an unresolved rating. Session progress is
the number of confirmed responses in that session, not lifetime analytics.
Next resets the answer/review state for the next question. Finish can end a partial
session; it reports the actual count of confirmed actions and offers a catalog link.
The finish action is disabled during a write. No session/outbox is persisted locally.

`widgets/question/question-study` composes sibling reveal, depth and grading
features for both routes. Reveal stays local and is controlled by the widget;
grading intent survives hide/reveal. The same safe Markdown renderer runs on the
server for standalone questions and in the browser for review query results.
Only fixed bundled grammars are included; no server client/configuration crosses
that boundary. This adds renderer/highlighter code to the review browser bundle.

`features/review-question` owns a single immutable `{questionId,rating,requestId}`
intent. A synchronous in-flight guard prevents same-tick double clicks; a UUID
is generated only when the user first chooses a rating. Manual retries reuse the
same intent, including after 409. Once an action is unresolved, alternative ratings
are disabled. Reveal, depth, rating and session advancement are locked during
submission. Network/409/500 failures retain the question/selection, never increment
progress, and provide retry. A persistent conflict requires Backend investigation;
there is no invented conflict-resolution endpoint or automatic fresh UUID.
Navigation away/reload discards in-memory UI state; durable replay is deferred P2.

After the typed API confirms the same action and supplies a zoned `nextDueAt`,
the mutation cancels stale in-flight due reads, removes the confirmed card from
cached due data, then invalidates due, statistics/overview and the relevant
question key. No optimistic removal or scheduling calculation occurs. Refetch
failure cannot reinterpret a confirmed write as failed. Confirmation receives
keyboard focus and displays the supplied date in the explicitly labeled browser
timezone; profile-timezone settings are unavailable in the provisional schema.
F-07 adds statistics screens/DTOs and verifies mounted cache refetch, as described below.

The only new runtime dependency is pinned `@tanstack/react-query` 5.108.7: local
React state/the existing REST transport do not provide shared remote cache and
mutation invalidation. Usage follows the official [mutation](https://tanstack.com/query/latest/docs/framework/react/reference/useMutation)
and [query](https://tanstack.com/query/latest/docs/framework/react/reference/useQuery)
contracts. [api-contract.md](api-contract.md) records the explicitly user-approved
mock-only extension and real B-07/B-08/G3 checks still blocked on Backend handoff.

### Implemented Dashboard and Statistics (F-07, provisional contract)

Thin Server Component routes compose `widgets/statistics/statistics-overview`.
Its browser query observes the shared statistics key already invalidated by
confirmed grading. `entities/statistics/api` derives types from the pinned
OpenAPI and checks display fields without calculating metrics. The entity's
summary renders supplied counts, coverage, sample size, reporting interval and
topic links. `shared/lib/profile-time` formats zoned API instants in the explicit
profile timezone; no browser-zone fallback is used on these screens.

Lifetime coverage and period-specific attempts are labeled separately. A new
profile displays the API's zeros; an empty catalog has no coverage percentage.
No objective assessment is claimed, and absence of ratings is not poor recall.
Again/Hard remain subjective recall estimates. No weak-topic thresholds, trends,
charts or mastery/readiness index are inferred from sparse samples.

Initial loading, background updating, empty history/catalog, malformed responses
and retryable errors are explicit. A failed refresh hides previous counters.
Queries use the public API directly, `no-store`, no automatic retries and no
offline queue. No persistence or metrics live in frontend state. The user-approved
mock-only extension and remaining B-08 checks are described in `api-contract.md`.
F-07 tests verify mounted cache refresh after grade, timezone/DST transitions and
browser flows with explicit mocks; they do not close real integration gates.

## 5. Data contracts and typing

### Illustrative DTOs — OpenAPI is authoritative

```ts
type QuestionDetail = {
  id: string;
  slug: string;
  title: string;
  topicId: string;
  conceptId: string;
  difficulty: 'junior' | 'middle' | 'senior';
  priority: 'core' | 'important' | 'advanced' | 'optional';
  estimatedMinutes: number;
  contentRevision: number;
  answer: {
    quick: string;       // Markdown
    standard: string;    // Markdown
    deepDive?: string;   // Markdown
  };
  sourceLinks: Array<{ title: string; url: string }>;
};

type GradeReviewInput = {
  questionId: string;
  rating: 'again' | 'hard' | 'good' | 'easy';
  requestId: string;      // UUID, for idempotent retries
};
```

**Do not manually duplicate these interfaces in production code.** Generate actual types from OpenAPI; an explicit mapping layer may adapt them to UI view models. The wire format must use one naming convention across services: recommended **JSON camelCase**, exposed through Pydantic aliases on BE.

### Changing the contract across independent repos

1. Backend updates Pydantic schemas, OpenAPI, and contract tests.
2. Backend CI publishes versioned OpenAPI JSON as a CI/release artifact or stable immutable URL.
3. Frontend pins a specific snapshot in its repository and regenerates TS definitions.
4. FE CI verifies generated code matches the snapshot and contract/E2E tests verify compatibility.
5. Breaking changes require **a new API version or coordinated compatible migration**, never silently replacing fields.

Never copy Python models into FE by hand or create a third shared source repository solely for schemas.

## 6. Safe Markdown rendering

**Markdown is untrusted data, not executable UI.** Backend returns individual Markdown answer sections as strings. Frontend:

- uses `react-markdown` with `remark-gfm`;
- does not enable `rehype-raw`, arbitrary embedded HTML, or MDX;
- allows safe link protocols such as `https:` (optionally `http:`); rejects `javascript:` and `data:`;
- requires explicit allowlist sanitization and new security tests *before* considering raw HTML in a future release; it is absent from MVP;
- renders fenced code as text with syntax highlighting and copy controls;
- never executes JS/Python snippets or injects third-party scripts from learning content;
- accounts for accessible code blocks and outbound links.

Backend documents the Markdown format and validates its structure. Quick/Standard/Deep Dive are **separate structured sections**; the client must not infer them from arbitrary presentation formatting.

## 7. Client state and server mutations

- **Local UI state:** reveal, answer depth, drawer and expanded sections (`useState`).
- **URL state:** searchable/bookmarkable catalog filters and sorting.
- **Server state:** due queue, questions, and attempts via TanStack Query and initial server fetches.
- **Form state:** controlled fields or React Hook Form for sufficiently complex quiz/sprint forms.
- **Persistent study state:** Backend only; `localStorage` must not be the source of truth.
- **Future offline (P2):** IndexedDB + outbox synchronization; use idempotency and server timestamps to resolve conflicts.

F-03 stores only the mobile menu's open state locally and derives navigation from
the pathname. Reveal and selected answer depth will also be local state when
implemented. Shareable `filter`/`sort` choices belong in URL search parameters;
changing remote data (due queue, question state, statistics and mutations) belongs
in TanStack Query, alongside appropriate initial server fetches. F-03 introduces
neither filter behavior nor a Query provider before those responsibilities exist.

Example query keys:

```ts
export const queryKeys = {
  topics: ['topics'] as const,
  topic: (id: string) => ['topics', id] as const,
  question: (id: string) => ['questions', id] as const,
  due: ['reviews', 'due'] as const,
  stats: ['statistics', 'overview'] as const,
};
```

After `gradeReview`, invalidate `due` and `stats`, not the entire API cache. Never optimistically remove a question from the review queue without rollback handling.

## 8. Screen requirements

### `/dashboard`

- Primary CTA: “Continue review”.
- Due/overdue counts from API.
- Brief topic coverage and attempt trends.
- Weak areas only with sufficient evidence; otherwise honest empty state.
- No fabricated readiness index in MVP.

### `/topics/[slug]`

- Concept → question list.
- Priority, difficulty, estimated minutes and last review time.
- Quick Core / Important / Advanced filters.
- `Previously difficult` is historical metadata, not the user's current measured score.

### `/questions/[id]`

- Question title and metadata, answer initially hidden.
- `Reveal` unlocks Quick / Standard / Deep Dive tabs.
- Show code and documentation appropriate to the selected explanation depth.
- Allow self-rating only after reveal in the normal flow.
- Display server-confirmed rating result and next review date.

### `/review`

- Due queue, session counter, current progress, exit action.
- Keyboard shortcuts must respect focus and text inputs.
- Completion summary uses measured results only, not invented points.

### `/statistics`

- Daily attempt counts, due total, rating distribution, and topic coverage.
- Always show reporting period and sample size; do not interpret a tiny sample as mastery.

## 9. Accessibility and design system

- Semantic headings, landmark navigation, logical tab order.
- Use genuine `<button>` and `<a>` controls, not clickable `div` elements.
- Visible focus, keyboard-completable study sessions.
- Error and success states must not rely on color alone.
- Target an explanation line width around 65–80 characters; allow horizontal scroll within code blocks rather than breaking layout.
- Light/dark themes are optional in MVP if implementation remains simple.
- Appropriate touch targets; mobile-first design for 10–15-minute review sessions.

## 10. Tests and CI

### Unit and component tests

- `AnswerReveal` does not expose the answer before user action.
- Depth switching retains question state.
- `ReviewQuestion` prevents duplicate submissions and handles failure/retry cleanly.
- Markdown renderer does not execute HTML, `javascript:` URLs, or inline scripts.
- Loading, empty, error, and filtering states behave as specified.

### Integration and E2E

- `topic → question → reveal → rating → updated due` against a test backend or clearly labeled contract mock.
- API compatibility tests cover schema compilation and runtime error mapping.
- Include axe/accessibility smoke checks for critical pages where feasible.

### CI pipeline

```text
install from lockfile
  → lint / format-check
  → typecheck
  → unit & component tests
  → API generated-code synchronization check
  → production build
  → E2E smoke (separate job or nightly)
```

Lint and tests must never call a live LLM or require a private chat archive.

### F-08 verification gates (explicit contract mocks)

Playwright project names and report metadata identify contract-mock mode and the
pinned snapshot version. The loopback HTTP fixture server handles RSC reads;
per-browser route mocks handle review/statistics and keep simulated events isolated.
Closing designated fixture sockets exercises server network failures without a
global outage or another test's state. The full journey starts with track/topic
selection and verifies confirmed grading, due changes, statistics and reload.

`e2e/accessibility.spec.ts` uses the pinned development-only `@axe-core/playwright`
to scan whole rendered pages with default rules, including answer depths, review
transitions, errors/empty states/404 and mobile navigation. Browser contrast and
ARIA checks complement RTL control relationships, keyboard/focus traversal,
responsive layout and Markdown XSS tests. No axe rule or page region is excluded.
Automated scans do not replace human screen-reader assessment.

The CI Playwright step includes accessibility on desktop/mobile; reports attach
axe findings and retain screenshots/traces on failure. CI uploads HTML/results
for seven days. See [onboarding](onboarding.md) for exact commands and artifact
interpretation. Neither mock reloads nor green frontend CI verify real Backend
idempotency, persistence, FSRS, metrics or CORS. Published Backend artifacts,
migrations and a dedicated test profile remain separate integration prerequisites.

## 11. Configuration and local development

```dotenv
# .env.example
API_INTERNAL_URL=http://127.0.0.1:8000
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

- `API_INTERNAL_URL` is server-only.
- Any `NEXT_PUBLIC_*` value is public and must not contain credentials or secrets.
- FE starts independently; the complete flow requires a separate backend running on port 8000.
- Typed mock fixtures enable FE-only CI.
- Never commit `.env.local`.

## 12. Documentation and AGENTS.md

For every FE module with nontrivial logic, document its responsibilities, limits, and relevant ADR. Avoid comments restating obvious JSX.

Root `AGENTS.md` specifies:

- stack and install/lint/typecheck/test/build commands;
- FSD-lite import rules and prohibition on FE domain scheduling;
- pinned OpenAPI regeneration workflow;
- Markdown security requirements;
- acceptance criteria and ban on fictional production statistics;
- links to PRD and Backend API contract.

## 13. Architectural decision records (planned)

- **ADR-FE-001:** Independent Frontend repository + API-only boundary.
- **ADR-FE-002:** FSD-lite instead of full formal FSD or strictly layered architecture.
- **ADR-FE-003:** Safe Markdown renderer without MDX.
- **ADR-FE-004:** Generated OpenAPI types with pinned schema snapshot.
- **ADR-FE-005 (public deployment):** Authentication, same-origin BFF/proxy, cookie strategy.

## 14. Official references

- Next.js App Router: https://nextjs.org/docs/app
- Server / Client Components: https://nextjs.org/docs/app/getting-started/server-and-client-components
- Backend for Frontend considerations: https://nextjs.org/docs/app/guides/backend-for-frontend
- Next.js MDX/Markdown guidance: https://nextjs.org/docs/app/guides/mdx
- TanStack Query: https://tanstack.com/query/latest/docs/framework/react/overview

---

**Initial FE sequence:** bootstrap, introduce design primitives and typed API client, build `/topics/[slug]` and `/questions/[id]` on typed mocks, then integrate real FastAPI without rewriting the question-card UI. Follow the task-level implementation plan for exact sequencing and gates.
