# Interview Hub Frontend — Implementation Plan

> **Repository:** `interview-hub-frontend` — separate Git repository, not a monorepo.  
> **Stack:** Next.js App Router · strict TypeScript · Tailwind CSS · shadcn/ui · TanStack Query · OpenAPI client.  
> **Version:** 1.0 · 2026-12-11 · **Status:** In progress — F-01 implemented; lockfile commit pending. F-02 implemented and locally verified in approved mock-only mode on 2026-12-17; Gate G1 awaits Backend B-04. F-03 implemented and locally verified on 2026-12-17. F-04 frontend implementation verified against the existing mock-only contract on 2026-12-17; real integration awaits B-04. F-05 reader implementation verified against the existing mock-only contract on 2026-12-18; structured supplemental sections and Gate G2 await B-04. F-06 implemented and locally verified against the explicitly user-approved mock-only review extension on 2026-12-18; Gate G3 awaits versioned B-07/B-08 and real Backend verification. F-07 implemented and locally verified against the explicitly user-approved mock-only statistics extension on 2026-12-18; real acceptance awaits versioned B-08. F-08 frontend quality gates implemented and locally verified against explicit contract mocks on 2026-12-18; hosted CI and real Backend integration remain unverified. F-09 and later tasks remain TODO.
> **Related documents:** `AGENTS.md`, `docs/prd.md`, `docs/architecture.md`, `docs/api-contract.md`, and `docs/onboarding.md`.

## 0. Goal and scope

Build an interface that encourages users to **recall a concept before reading its answer**, safely displays Quick / Standard / Deep Dive explanations, records recall ratings through Backend, and shows real learning progress.

**MVP journey:** Track/Topic → Question (answer hidden) → Reveal → Quick/Standard/Deep Dive → Grade review → Due/Statistics. The pilot covers JavaScript / Event Loop / Promises, starting with 3–5 cards through typed mocks or the real API, expanding to 30–50 reviewed Backend cards.

Backend is an independent repository and the source of truth for Markdown/JSON, FSRS, events, and statistical calculations. **Frontend must not read Backend `.md` files, access PostgreSQL, implement FSRS, or modify the Backend repository.**

**Excluded from MVP:** full quizzes, Sprint, ChatGPT import UI, AI/mock interviews, PWA/offline, multi-user auth, execution of examples, Redis/BFF without an ADR, and fictional readiness percentages.

### Agent working rules

1. Read `AGENTS.md`, architecture, current task, actual code, `package.json`, and `git status`; do not assume planned files already exist.
2. Implement **one `F-xx` task at a time**. Avoid broad refactors and Backend edits.
3. Use a **pinned** Backend OpenAPI JSON, generated TypeScript types, and accurately labeled mocks; do not invent near-duplicate DTOs.
4. Each task includes relevant tests, empty/error/accessibility coverage, and a concise report of what was actually verified.

## 1. Dependency map

```text
F-01 Bootstrap ──> F-03 Shell/navigation ──> F-04 Catalog/topics ──> F-05 Question/reveal
      │                     │                       │                   │
      └────> F-02 OpenAPI + fixtures <───────────────────────────────────┘
                           ▲                                           │
               B-04 catalog OpenAPI                         B-07 GradeReview + B-08 Stats
                                                                       │
                                                     F-06 Review session → F-07 Dashboard/stats
                                                                                  │
                                                                            F-08 E2E/CI
                                                                                  │
                                                                            F-09 Release
```

**Parallel development:** F-01, F-03, and basic UI components can precede B-04 using typed fixtures. **Final F-02** requires published B-04 OpenAPI. Real F-06/F-07 integration requires B-07/B-08. A mock-only run does **not** prove integration readiness.

## 2. P0 tasks

### F-01 — Bootstrap Next.js and quality tooling

**Dependencies:** none. **Outcome:** an independently runnable Frontend.

**Subtasks**
- [x] Initialize independent Next.js App Router repo with TypeScript `strict`, Tailwind, ESLint and Prettier; choose `pnpm`, generate lockfile, pin mutually compatible dependency versions.
- [ ] Commit the lockfile with the bootstrap files. The `git add` approval request was rejected; files remain untracked in the initialized local repository.
- [x] Create only necessary `src/app`, `widgets`, `features`, `entities`, and `shared` directories following **FSD-lite**; avoid unused layers or abstractions.
- [x] Add basic shadcn/ui primitives, theme/typography, readable content width, and responsive layout foundations.
- [x] Set up Vitest + Testing Library and Playwright with minimal smoke coverage; create `src/tests/fixtures` for test data.
- [x] Add `.env.example`: `API_INTERNAL_URL=http://127.0.0.1:8000`, `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000`. Never put secrets in `NEXT_PUBLIC_*`.
- [x] Add README for independent startup, mock mode and prerequisites; GitHub Actions steps for lint, typecheck, unit tests, and production build.

**Acceptance:** app boots by itself, a basic route renders, typecheck/build pass, and no shared Backend workspace exists. **Tests:** render smoke, CI build.

**Implementation — 2026-12-17:** The standalone `/` route uses Server Components, a light theme, system fonts, shadcn/ui Button/Card primitives, a 75ch reading width, and a keyboard skip link. Only `app`, `shared`, and test directories are needed at this stage; unused FSD layers are deferred. Node.js 26.13.1, pnpm 11.15.1, exact dependency versions, and the lockfile are pinned in the working files. `pnpm-workspace.yaml` contains package-manager settings only, with no shared packages or Backend workspace.

**Verified locally:** `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` (1 test), `pnpm build`, and `pnpm test:e2e` (4 checks across desktop/mobile Chromium) passed. Production E2E covers rendering, viewport overflow, and keyboard access. The GitHub Actions workflow is configured; a hosted CI run has not been performed. Turbopack required execution outside the local sandbox and a fresh build cache after the sandbox denied a local port.

**Limitations:** Mock mode and API integration intentionally remain F-02 work; `.env.example` is documentation only in F-01. ESLint 9 emits an upstream deprecation warning but matches the declared peer ranges of Next.js's lint plugins. There are no code/test blockers or Backend changes. The only unfinished F-01 item is the Git commit: staging was not authorized, so no commit was created.

### F-02 — OpenAPI code generation, API client, and mocks (Gate G1)

**Dependencies:** F-01; final schema snapshot from B-04. **Outcome:** strongly typed API calls without duplicate handwritten interfaces.

**Subtasks**
- [ ] Add `contracts/openapi.json` as a pinned snapshot of a **specific** Backend artifact. A temporary handoff fixture is allowed before G1 only if clearly labeled `mock-only`.
- [x] Add the user-approved temporary `mock-only` handoff snapshot `0.0.0-mock-f02.1`; record provenance and limitations in `docs/api-contract.md`. This does not complete the published-artifact requirement above or close G1.
- [x] Generate `src/shared/api/generated/openapi.ts` using `openapi-typescript`; use `openapi-fetch` for typed requests. Never hand-edit generated files.
- [x] Add browser `shared/api/client.ts` and server `server-client.ts`; validate configuration and map unified `{error:{code,message,details?},requestId}` envelopes.
- [x] Implement `api:generate` and `api:check` scripts so CI detects stale generated files relative to the pinned snapshot.
- [x] Add test-only typed camelCase fixtures matching the pinned mock-only snapshot for 200/404/422/500 responses and slow/empty/network-error states; no production learning content. Actual Backend DTO compatibility remains blocked on B-04.
- [x] Verify `API_INTERNAL_URL` never appears in the browser API bundle or production browser assets; protect server imports with `server-only` and document Backend allowlist CORS requirements without proxy/wildcard hacks.
- [ ] Replace provisional fixtures with the published B-04 contract and verify actual responses and browser CORS against Backend before closing G1.

**Acceptance:** deterministic TS generation, normalized errors, no shadow DTOs. **Tests:** `api:check`, typecheck, success/error mock tests.

**Implementation — 2026-12-17 (mock-only):** The temporary catalog-only OpenAPI snapshot is explicitly labeled and contains no review/statistics endpoints. Generated types include its SHA-256. Codegen is offline, rejects external `$ref`s, and checks for drift without rewriting files. Browser/server factories validate separate HTTP(S) origins; the server module is `server-only`. Shared transport normalizes HTTP/network/invalid-JSON errors, preserves Backend error details/correlation IDs and cancellation, defaults to `no-store` and omitted credentials, and never retries automatically. Synthetic fixtures are confined to tests and constrained by generated response types; no UI routes, production mock mode, business rules, or F-03 functionality were added.

**Changed files:** `contracts/openapi.json`; `src/shared/api/{client,server-client,create-client,config,errors}.ts` and `generated/openapi.ts`; `scripts/{generate-api,check-api-browser}.mjs`; `src/tests/{api-client,api-config,server-api-client}.test.ts`; `src/tests/fixtures/{catalog.ts,README.md}`; `package.json`, `pnpm-lock.yaml`, `eslint.config.mjs`, `.prettierignore`, `.github/workflows/ci.yml`, `.env.example`, `README.md`, `docs/api-contract.md`, and this plan. Existing application routes and Backend files were not modified. With the repository still untracked, existing-file changes were reviewed against a temporary pre-task copy rather than relying on an empty Git diff.

**Verified locally:** `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` (**39 tests**), `pnpm api:generate`, `pnpm api:check`, `pnpm build`, `pnpm api:check:browser --production` (browser API entry plus **9 Next.js browser assets**), and `pnpm test:e2e` (**4 desktop/mobile Chromium checks**) passed. An isolated temporary-copy check confirmed stale-schema rejection without generated-file writes, byte-identical repeated generation, and external-reference rejection. Initial test assertion issues were fixed; final review also added coverage for cancellation while reading an HTTP error body. Turbopack and Playwright required execution outside the sandbox to bind local ports; Turbopack also required a fresh generated cache after the sandbox failure.

**Open/blocking:** Backend B-04 has not published a versioned OpenAPI artifact, as confirmed by the user. The published-snapshot requirement, real DTO integration, and actual CORS checks remain unfinished; **Gate G1 is open**. Hosted GitHub Actions has not been run. The local mock checks do not prove Backend compatibility. The next Backend handoff is documented in `docs/api-contract.md`. F-03 is tracked below; no commit was created and the pre-existing F-01 commit item remains unchanged.

### F-03 — App shell, navigation, and foundational UX

**Dependencies:** F-01. **Outcome:** consistent responsive application layout.

**Subtasks**
- [x] Create MVP routes `/dashboard`, `/tracks`, `/topics/[slug]`, `/questions/[id]`, `/review`, `/statistics`, `/settings`, initially with honest empty or placeholder states.
- [x] Implement `widgets/app-shell` (sidebar/topbar/breadcrumbs/navigation), accessible links, visible focus, keyboard support and mobile navigation.
- [x] Add `loading.tsx`, `error.tsx`, `not-found.tsx`, skeletons, and consistent inline/toast error patterns. Persistent inline feedback with Retry is the chosen pattern; no toast service is needed at this stage.
- [x] Document state placement: local (`reveal`, selected depth), URL (`filter`, `sort`), remote (TanStack Query).
- [x] Do not advertise P1 `/quiz`, `/sprint`, or `/imports` routes as working features.

**Acceptance:** primary links navigate correctly and mobile layouts are usable; unfinished pages never show fabricated metrics. **Tests:** navigation/layout, focus smoke, responsive viewport.

**Implementation — 2026-12-17:** `/` redirects to `/dashboard`; all seven MVP routes render explicit unavailable placeholders without API calls, fixture content, counts, or study controls. The shared Server Component shell supplies the topbar, desktop sidebar, readable content width and a single skip-link target. Client navigation handles active links, generic catalog breadcrumbs, and an in-flow mobile disclosure with Enter/Space, Escape/focus restoration, link-close and history reset. Named loading status, reduced-motion-aware decorative skeletons, a safe retryable inline error, and a custom 404 provide the foundational states. State ownership and the error pattern are documented in `docs/architecture.md`. No dependencies, API schemas, Backend files, or later-stage behavior were added.

**Changed files:** `src/app/layout.tsx`, `page.tsx`, the seven route `page.tsx` files, and `loading.tsx`, `error.tsx`, `not-found.tsx`; `src/widgets/app-shell/{app-shell,navigation}.tsx`; `src/shared/ui/{page-placeholder,skeleton,inline-error}.tsx`; `src/tests/{home,app-shell,page-states}.test.tsx`; `e2e/home.spec.ts`; `README.md`, `docs/architecture.md`, and this plan. Because the repository still has no tracked baseline, the final scope review used a temporary pre-task file snapshot. Existing unrelated files and the F-01 commit item were preserved.

**Verified locally:** `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` (**56 tests**), `pnpm api:check`, `pnpm build`, `pnpm api:check:browser --production` (**13 browser assets**), and `pnpm test:e2e` (**28 desktop/mobile Chromium checks**) passed. E2E covers direct route entry, root redirect, all primary links, history, breadcrumbs, keyboard/focus, 320px layout, and unknown/P1 route 404s. Loading/error/Retry behavior is verified with RTL. An initial mobile test incorrectly queried a hidden menu through a visible-only locator; it was corrected and the full E2E suite passed. Turbopack required permission to bind a local port outside the sandbox and a fresh generated cache after the sandbox failure; the old cache was preserved in temporary storage. Playwright also ran outside the sandbox for its local server/browser.

**Open/blocking:** No unfinished F-03 items or F-03 blockers. Actual resource existence/404 checks on topic/question IDs, catalog data, reveal/rating, and remote state remain in their scheduled tasks; placeholders do not establish Backend compatibility. Gate G1 still awaits the versioned B-04 artifact and real response/CORS checks. Hosted GitHub Actions was not run. **F-04 implementation and its remaining integration gate are recorded below.**

### F-04 — Tracks, topics, catalog, and filters

**Dependencies:** F-02 and F-03; real API integration requires B-04. **Outcome:** choose role → topic → question list.

**Subtasks**
- [x] Use the typed API client for `GET /tracks`, `/topics`, `/topics/{slug}`, `/questions`, including bounded **offset + limit** pagination and documented topic/priority/difficulty filters.
- [x] Implement `entities/topic`, `entities/question`, `features/filter-questions`; put filters in URL query parameters for reproducible navigation.
- [x] Show difficulty, priority, estimatedMinutes, and historical difficulty only when provided by API data.
- [x] Implement loading, empty, 404, retryable error, and pagination states without copying Markdown into the FE repository.
- [x] Use Server Components for initial navigation/fetches as appropriate; Client Components for interactive filters. Avoid unnecessary Next.js proxy Route Handlers.

**Acceptance:** real API supports role and topic browsing; filtering/pagination neither skips nor duplicates questions under stable ordering. **Tests:** filter/URL, empty/404/network, DTO mapping.

**Implementation — 2026-12-17 (existing mock-only contract):** `/tracks` loads tracks and topics through the server client; `?track=<slug>` selects topics using API `topicIds`. `/topics/[slug]` resolves the topic's canonical API ID before requesting questions. Topic selection stays in the route; priority, difficulty, offset and limit stay in query parameters. `features/filter-questions` validates URL input, applies drafts explicitly, resets the offset on changes, and restores selections on reload/back/forward. Pagination uses Backend response windows and preserves their order. The UI shows only supplied difficulty/priority/estimatedMinutes; historical difficulty is omitted because the pinned schema has no such field. Stable question-ID links still open the existing placeholder; F-05 is untouched.

**States and boundaries:** Accessible loading, empty results, missing direction, topic-specific 404, safe inline errors with in-place retry, and first-page recovery for out-of-range offsets are implemented. Failed question requests keep filter controls and URL state. Server Components own reads with `no-store`; Client Components own filter/retry transitions. No proxy, dependencies, production fixtures, schema changes, Backend changes, Markdown, reveal or review behavior were added. Contract assumptions and state ownership are documented in `docs/api-contract.md` and `docs/architecture.md`.

**Changed files:** `src/app/tracks/page.tsx`, `src/app/topics/[slug]/{page,not-found}.tsx`; `src/entities/{topic,question}/`, `src/features/filter-questions/`, `src/widgets/catalog/`, `src/shared/ui/retry-request.tsx`; `src/tests/{catalog,question-filters,home}.test.tsx`, test fixtures/README; `e2e/{catalog,home}.spec.ts`, `scripts/test-catalog-api.mjs`, `playwright.config.ts`; README, architecture, API-contract documentation and this plan. The untracked repository was compared against a pre-task file snapshot; unrelated files, generated types, pinned OpenAPI, dependencies/lockfile and the question page remain unchanged.

**Verified locally:** `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` (**83 tests**), `pnpm api:check`, `pnpm build`, `pnpm api:check:browser --production` (**15 browser assets**) and `pnpm test:e2e` (**36 desktop/mobile Chromium checks**) passed. Playwright uses an explicit test-only HTTP fixture API for server reads. It verifies the stable 23-item traversal without skips/duplicates, track/topic/question navigation, filter/offset reset, refresh/history, 320px layout, keyboard use, empty/out-of-range/404/loading and successful retry with retained filters. Initial E2E failures came from selectors matching label option text and Next.js's extra route-announcer alert; accessible-role selectors and main-scoped alerts fixed them, then the entire suite passed. A reset edge case with unsaved drafts also has regression coverage. Turbopack required execution outside the sandbox and a fresh generated cache after a denied local port; the previous cache was preserved. Playwright required local server/browser permissions as well.

**Open/blocking:** All five frontend implementation subtasks are complete against the existing provisional contract. Full acceptance remains blocked on the published Backend B-04 artifact: actual DTO compatibility, role/topic responses, stable ordering and real browser CORS have not been verified. The snapshot and Gate G1 remain explicitly mock-only/open. Historical difficulty requires a Backend-owned contract field before it can be displayed. Hosted CI was not run; dependencies were unchanged, so no installation was needed. **F-05 implementation and its remaining contract blockers are recorded below.**

- [ ] Verify F-04 acceptance against the published B-04 contract and real Backend, including stable pagination ordering (blocked by the existing G1 dependency).

### F-05 — Question page, reveal, and safe Markdown (Gate G2)

**Dependencies:** F-02, F-04, B-04 and 3–5 published cards. **Outcome:** core study interaction.

**Subtasks**
- [x] Fetch `GET /questions/{id}` and display title, metadata, references; **hide the answer by default**, revealing only after explicit user action.
- [x] Support Quick/Standard/Deep Dive using structured DTO sections; omit absent/blank optional Deep Dive tabs and show a useful fallback.
- [ ] Support Code Examples, Pitfalls and Senior Notes using structured DTO sections. **Blocked:** these fields are absent from the pinned contract; a Backend-owned versioned artifact is required. Code fences inside existing depths are supported.
- [x] Render with `react-markdown` + `remark-gfm`, safe URL schemes; forbid MDX, `rehype-raw`, HTML execution, iframes and dangerous image embeds. Code fences support highlighting and copy only.
- [x] Design concise readable answers; let code blocks scroll horizontally with copy controls and language labels. Distinguish external links.
- [x] Preserve focus and screen reader semantics; do not allow self-rating before answer reveal.
- [x] Never treat `revealed` as proof of mastery; it is UI state only.

**Acceptance:** user can attempt an answer **before** viewing it; no JavaScript executes from Markdown; switching answer depth works; 404 does not produce a blank screen. **Tests:** hidden/reveal, depth, URL sanitation, raw HTML/JS URL, fenced code, keyboard.

**Implementation — 2026-12-18 (existing mock-only contract):** `/questions/[id]` now reads the typed detail endpoint on the server with `no-store`, displays the title, supplied metadata and safe source references, and handles loading, question-specific 404 and retryable API errors. Separate reveal/depth features keep local state; answer text is absent from the rendered DOM until explicit reveal. Quick/Standard/optional Deep Dive are independent DTO sections, with blank-section fallbacks. Focus stays on the reveal control; tabs support arrows, Home/End and named focusable panels. Question identity/revision changes and full reloads reset reveal. No rating controls, persisted history, mastery metrics or F-06 behavior were added.

**Markdown and code:** Server-only `react-markdown` + `remark-gfm` ignore raw HTML and disable image requests. Markdown/reference links share an absolute-HTTPS policy and external/new-tab labels. Shiki tokenizes statically bundled JavaScript/TypeScript/JSON grammars into React text spans; unsupported code fences use plain text. Code/table overflow stays inside the reading width. Clipboard controls handle pending/success/failure without executing snippets. Reveal is only a recall aid: the answer remains available in API/RSC payloads and is not a security boundary for future quizzes.

**Changed files:** `src/app/questions/[id]/{page,not-found}.tsx`, `src/app/globals.css`; `src/entities/question/{detail,question-metadata,question-card}`; `src/features/answer-{reveal,depth}/`; `src/widgets/question/question-reader.tsx`; `src/shared/lib/safe-url.ts`, `src/shared/ui/{content-link,code-block,markdown-renderer}.tsx`; new reader/Markdown unit tests, updated placeholder tests and typed fixtures; `e2e/{question,catalog,home}.spec.ts`, `scripts/test-catalog-api.mjs`; `package.json`, `pnpm-lock.yaml`, README, fixture README, architecture/API documentation and this plan. Dependencies are pinned to `react-markdown` 10.1.0, `remark-gfm` 4.0.1 and Shiki 4.6.1. The pinned OpenAPI/generated types and Backend remain unchanged. Existing untracked files were compared against a temporary pre-task snapshot; no commit was created.

**Verified locally:** `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` (**118 tests**), `pnpm api:check`, `pnpm build`, `pnpm api:check:browser --production` (**16 browser assets**), and `pnpm test:e2e` (**42 desktop/mobile Chromium checks**) passed. Coverage includes hidden/reveal/depth, focus/keyboard, absent/blank depth, question changes, safe references, raw HTML/MDX-like text, dangerous URL schemes/images, code escaping/highlighting/copy success and retry, API errors/404/loading, refresh and 320px horizontal code scrolling. Two initial test typing errors were corrected. Turbopack required execution outside the sandbox and a fresh cache after the denied local port; the earlier cache was preserved in temporary storage. Playwright also required local server/browser permissions. Hosted CI and real Backend tests were not run.

**Open/blocking:** The structured Code Examples/Pitfalls/Senior Notes subtask remains unfinished because no fields exist in the current DTO. The versioned B-04 contract and 3–5 published cards are unavailable, so actual Backend responses/CORS and full Gate G2 acceptance remain unverified; G1 remains open. No schema expansion or parsing sections from Markdown headings was introduced in F-05. **F-06 implementation and its contract limitations are recorded below.**

- [ ] Verify F-05/G2 against the published B-04 artifact and 3–5 published cards, including the Backend-owned supplemental sections (blocked by the contract/content handoff).

### F-06 — Daily Review, recall ratings, and retry-safe mutations (Gate G3)

**Dependencies:** F-02, F-05, live B-07/B-08 endpoints. **Outcome:** persisted and reliable review grading.

**Subtasks — frontend behavior verified against the approved mock-only contract; real integration remains unchecked below**
- [x] Fetch `GET /reviews/due` and render due queue, current-session progress, start/next/finish controls. When empty, show “No reviews due today” with a link to **new questions** in the catalog.
- [x] Implement `features/review-question`: after reveal, allow `again/hard/good/easy`, show pending state, disable repeated clicks; never label recall ratings as objective correctness.
- [x] Generate UUID `requestId` **once per intentional grading action**; use the **same** UUID on network retry, and a new UUID only for a genuinely new grading action. Never generate a UUID for each automatic retry.
- [x] Call `POST /reviews/grade`; on confirmed success show API-supplied `nextDueAt`, remove the due card, invalidate reviews/due, statistics/overview, and relevant cached question state. Verified with synthetic responses; actual Backend timestamps remain a G3 check.
- [x] For 409/network/500 responses, preserve question and selected rating, provide Retry/Resolve, and do not falsely confirm persistence. Retry reuses the original action; a persistent conflict requires Backend investigation rather than an automatic replacement UUID.
- [x] Use TanStack Query for remote state/mutations and local state for reveal/depth; optimistic updates require an explicit rollback policy. No optimistic history updates were introduced.
- [ ] Replace the approved provisional review schemas with a versioned B-07/B-08 artifact and verify real idempotency, conflicts, nextDueAt, browser CORS and persistence after refresh/restart before closing G3.

**Acceptance:** double clicks and network retries do not create two events; backend state persists after refresh; a due card disappears only after confirmation. **Tests:** stable UUID, double click, network retry, 409/error, invalidation, empty queue.

**Implementation — 2026-12-18 (explicitly approved mock-only review extension):** Inspection confirmed that the pinned catalog contract had no review paths or DTOs. The user explicitly approved a temporary F-06 extension while keeping G3 open. Snapshot `0.0.0-mock-f06.1` adds only due/grade paths and generated review models; existing catalog contracts are unchanged. No statistics endpoint/schema or F-07 screen is added. Provenance, provisional response envelopes, complete ordered queue and idempotency/conflict assumptions are recorded in `docs/api-contract.md`.

`/review` now loads the due queue through the browser client, with loading/error/retry/empty states. Start captures API order for one session; background reads cannot discard the active question or unresolved rating. Next hides the next answer, and Finish shows only this session's confirmed count. The empty-state link opens the catalog; no unsupported unreviewed filter is invented. The standalone question reader also permits grading after reveal through the same composed widget/features.

One immutable grading payload/UUID survives manual retries and hide/reveal. A synchronous guard prevents duplicate submissions before React rerenders. Pending submission disables reveal/depth/rating/finish controls. Errors retain context; no success or progress is shown until the API confirms the same action and supplies a valid zoned `nextDueAt`. Confirmed writes remove the cached due card and invalidate due, statistics and the relevant question query; background refetch failures cannot change write confirmation. Dates use the explicitly labeled browser timezone, since profile timezone is absent from the mock contract. There is no FSRS, local history/outbox, new auth or Backend edit.

**Changed files:** `src/app/{layout,providers}.tsx`, `src/app/review/page.tsx`; `src/widgets/review/*`, `src/widgets/question/{question-reader,question-study}.tsx`; `src/features/review-question/*` and answer-reveal/depth; `src/entities/review/*`, `src/entities/question/detail.ts`; `src/shared/api/query-keys.ts`, generated API types and `src/shared/ui/markdown-renderer.tsx`; pinned OpenAPI, package/lockfile; unit tests/helpers/fixtures, `e2e/review.spec.ts` and obsolete placeholder assertions; `.github/workflows/ci.yml` (public API origin for the E2E build), README, architecture/API/fixture documentation and this plan. TanStack Query 5.108.7 is the only new runtime dependency. The safe Markdown/highlighting implementation now also handles browser-fetched review content with the same fixed grammars and sanitation policy.

**Verified locally:** `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` (**136 tests**), `pnpm api:check`, `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:3201 pnpm build`, `pnpm api:check:browser --production` (**19 assets**) and `pnpm test:e2e` (**48 desktop/mobile Chromium checks**) passed. Unit coverage includes stable UUID, same-tick double click, 409/network/500 and malformed/mismatched confirmation, cache invalidation, retained choice/depth, empty/loading/retry/404 and session controls. E2E covers topic → question → reveal → grade → due, a simulated committed write with a lost response and same-UUID retry, refresh of mock state, conflicts, pending controls, safe client Markdown, keyboard focus and 320px layout. Two test-only TypeScript narrowing errors were fixed. Turbopack required permission outside the sandbox and a fresh cache after the denied local port; the previous cache was preserved in `/tmp`. Playwright also used authorized local servers/browser execution. Since the repository files were already untracked, final review compared them with a temporary pre-task snapshot: no files were deleted, no unrelated source changed, catalog schemas/paths and all F-07+ plan sections remain unchanged. No Git commit was created.

**Open/blocking:** G3 remains open: no published B-07/B-08 artifact or running Backend test profile was supplied. Mock events/date/reload checks do not prove actual persistence, real idempotency, FSRS, CORS or real statistics updates. Statistics invalidation is tested against cached fixtures; its UI remains F-07. A full page reload/navigation away drops unresolved in-memory intent; durable offline replay remains P2. Hosted CI and real Backend checks were not run. Existing G1/G2 blockers remain unchanged. **F-07 was not started.**

### F-07 — Dashboard, Statistics, and honest metrics

**Dependencies:** F-02, F-06, B-08. **Outcome:** visible, verifiable study progress.

**Subtasks — frontend behavior verified against the approved mock-only contract; real integration remains unchecked below**
- [x] Build `/dashboard` with due count, “Continue Review” CTA, topic coverage, and an understandable empty profile state.
- [x] Build `/statistics` showing attempts, recall rating distribution, coverage, reviewed questions and reporting interval **from API only**; UI must not invent or independently redefine business metrics.
- [x] Distinguish “not studied”, “not assessed” and “poor recall”; never show a fabricated readiness/mastery percentage.
- [x] Provide loading/empty/error states; avoid misleading charts with insufficient samples.
- [x] Verify post-grade cache invalidation and correct UTC-to-profile-timezone presentation.

**Acceptance:** displayed numbers agree with API after reload and show 0 for a new profile rather than demo data. **Tests:** zero state, update after review, timestamp formatting, API failures.

**Implementation — 2026-12-18 (explicitly approved mock-only statistics extension):** The user approved a temporary F-07 contract after inspection confirmed no statistics path/DTO or versioned B-08 artifact was available. Snapshot `0.0.0-mock-f07.1` adds `GET /api/v1/statistics/overview` and generated statistics models only; existing catalog/review paths and schemas remain unchanged. All aggregates, coverage percentages, reporting boundaries and profile timezone come from the API. There is no client aggregation, scheduling, readiness index, production fixture fallback or new dependency.

`/dashboard` now displays due count, Continue Review when due, lifetime coverage and topic links. `/statistics` also displays attempts, all four recall-rating counts and sample size for the API-selected reporting interval. Lifetime coverage and period-specific events are labeled separately. New profiles display API zeros; an empty catalog has unavailable coverage. Explanations distinguish unstudied questions, absent objective assessment and subjective poor recall. No charts or weak-topic thresholds infer mastery from sparse data.

Both routes compose a shared TanStack Query widget using the statistics key already invalidated by confirmed grading. Initial loading, updating cached data, empty history/catalog, API/malformed-data errors and manual retry are explicit; failed refresh hides stale counters. Required display fields are checked without recomputing business metrics. Supplied percentages retain their precision. Reporting timestamps use the API profile timezone, including midnight/DST changes; the existing F-06 grade confirmation remains explicitly browser-zone based because its response has no profile timezone.

**Changed files:** `src/app/{dashboard,statistics}/page.tsx`; `src/widgets/statistics/statistics-overview.tsx`; `src/entities/statistics/{api.ts,statistics-summary.tsx}`; `src/shared/lib/profile-time.ts`, shared query-key comment; pinned OpenAPI and regenerated types; `src/tests/statistics.test.tsx`, typed statistics fixtures, updated home assertions; `e2e/statistics.spec.ts`, relevant home/review coverage; README, fixture README, architecture/API documentation and this plan. No Backend, dependency, CI, F-08 implementation or later-task changes.

**Verified locally:** `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` (**155 tests**), `pnpm api:check`, `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:3201 pnpm build`, `pnpm api:check:browser --production` (**21 assets**) and `pnpm test:e2e` (**50 desktop/mobile Chromium checks**) passed. Coverage includes API zeros, empty catalog/period, supplied precision, distribution, malformed/missing data, network/404/500 errors/retry, failed background refresh, actual mounted statistics refetch after confirmed grade (no change after failed grade/reveal), UTC-to-profile date/DST transitions, 320px layout, keyboard controls and topic → reveal → grade → due → statistics → reload against explicit mocks. An incidental percentage-rounding issue was corrected and regression tested. Turbopack needed permission outside the sandbox and a fresh generated cache after the forbidden local-port failure; the prior cache was preserved in temporary storage. Playwright likewise required local server/browser permissions. Existing untracked source was compared to a temporary pre-task snapshot: no files were removed, original contract paths/schemas and F-08+ plan sections remain unchanged. No commit was created.

**Open/blocking:** No versioned B-08 artifact or running Backend test profile is available. True aggregates, zero history, persistence after restart, reporting-period semantics, profile timezone and actual CORS remain unverified against Backend. Existing G1/G2/G3 blockers remain open. Hosted CI was not run; dependencies were unchanged, so installation was unnecessary. Frontend F-07 behavior is complete within the approved mock-only scope. **F-08 was not started.**

- [ ] Replace the provisional statistics contract with the versioned B-08 artifact and verify F-07 acceptance against a real Backend profile, including post-grade/reload aggregates, zero history, reporting timezone and CORS.

### F-08 — E2E, accessibility, and CI quality gates

**Dependencies:** F-03…F-07, running Backend and migrations. **Outcome:** testable end-user experience.

**Subtasks**
- [x] Add Vitest/RTL tests for features/widgets and Playwright E2E against a real test Backend or explicit contract mock; clearly distinguish both in reports.
- [x] Critical E2E: track/topic → question → reveal → grade → due update → statistics → refresh; also 404, disconnected Backend, empty due.
- [x] Test keyboard navigation, aria, focus, responsive viewports, and Markdown XSS smoke; include accessibility in CI.
- [x] CI pipeline: frozen pnpm install → ESLint/format → strict tsc → Vitest → `api:check` → production build → Playwright smoke where supported.
- [x] Update README/onboarding with OpenAPI snapshot updates, mock mode, and working across two separate repositories.

**Acceptance:** FE CI is green and real integration is checked separately (mock-only E2E is **not** proof of full integration). **Tests:** report executed suites and their actual results.

**Implementation — 2026-12-18 (explicit contract mocks):** Existing feature/widget tests and browser journeys are extended without changing product behavior or the pinned `0.0.0-mock-f07.1` contract. RTL now verifies reveal/tab ARIA targets across hide/reveal and focus on confirmed grading/session finish. The critical browser journey starts at track selection, opens a topic/question, reveals and grades, then checks due/statistics and reload. Dedicated socket-disconnection scenarios exercise Next.js server fetch failures while preserving URL filters and recovery; browser API disconnection recovers to an explicitly empty queue.

Whole-page axe scans cover dashboard, statistics, catalog/topic filters, hidden/revealed question depths, client-rendered review Markdown, queue/confirmation/finish, errors, empty history/due, 404 and expanded mobile navigation. The new keyboard-only review path checks skip-link entry, reveal/depth, grading, next question and finish. Desktop/mobile Chromium projects retain existing responsive, Markdown XSS, pending/conflict, stable retry UUID and loading/error checks. `@axe-core/playwright` 4.14.1 is the sole new direct dependency (development only), supplying browser contrast/name/ARIA analysis alongside explicit focus tests; no rules or page regions are excluded.

Playwright project names and report metadata explicitly identify contract mocks and the pinned snapshot. CI keeps frozen install → lint/format → strict TypeScript → Vitest → codegen check → production build/browser isolation → Playwright, including accessibility. HTML reports contain axe JSON findings and failure screenshots/traces; the workflow uploads them with seven-day retention. `docs/onboarding.md` and README document exact commands, fixture boundaries, report interpretation, versioned OpenAPI updates and independent Backend startup/migration ownership.

**Changed files:** `.github/workflows/ci.yml`, `playwright.config.ts`, `package.json`, `pnpm-lock.yaml`; `e2e/{accessibility,disconnected-api,review}.spec.ts`, shared test helper `e2e/support/review-contract-mock.ts`; `scripts/test-catalog-api.mjs`; `src/tests/{question-reader,review-session}.test.tsx`, fixture README; README, `docs/{onboarding,architecture,implementation-plan}.md`. Application source, OpenAPI JSON/generated types, Backend and F-09+ are unchanged. Existing untracked files were preserved and changes reviewed against a temporary pre-task snapshot; no commit was created.

**Verified locally:** `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm format:check`, `pnpm typecheck`, `pnpm test:unit` (**156 tests**), `pnpm api:check`, `NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:3201 pnpm build`, `pnpm api:check:browser --production` (**21 assets**) and `CI=1 pnpm test:e2e` (**74 tests**, including **20 accessibility scenarios**, desktop/mobile Chromium, one worker, no retries needed) passed. The first browser run passed 70/74; two new test assumptions failed in both projects (an unscoped alert matched Next.js's route announcer, and keyboard traversal omitted a source link). Both were corrected before the successful full rerun. Axe reported no violations in the exercised states; automated scans are not a complete human accessibility assessment.

Local environment restrictions required authorized execution outside the sandbox for the external pnpm store, Turbopack's local port and Playwright servers/browser. A generated cache retaining the denied-port error was preserved in `/tmp` before a successful clean production build. No application workaround or dependency upgrade was introduced for these environment failures. Chromium was already installed; no browser download was needed.

**Open acceptance checks / blockers**
- [ ] Execute the configured GitHub Actions workflow on a committed/pushed repository and record its hosted result. The equivalent local commands passed; a hosted green run is not claimed.
- [ ] Obtain versioned B-04/B-07/B-08 OpenAPI and a running compatible Backend with migrations and dedicated test profile; verify actual responses, CORS, idempotency, aggregates and persistence separately. Existing G1/G2/G3 blockers remain open. Mock reloads and CI do not prove real integration. F-09 release-readiness execution remains explicitly deferred until the user's command.

### F-09 — MVP release readiness

**Dependencies:** F-08 and BE B-10. **Outcome:** usable local frontend release.

**Subtasks**
- [ ] Run the full journey against real Backend and a dedicated local/test database; compare FE pinned OpenAPI with BE version.
- [ ] Review mobile/desktop UX, Markdown layout stability, absence of secrets in bundles, and source map/logging policy.
- [ ] Verify full refresh/back/forward on question/review pages, empty/404/network retries and preservation of user state on failures.
- [ ] Record genuinely unsupported capabilities and deferred P1 backlog; never label unfinished features as complete.

**Acceptance:** a user can review previously studied concepts, rate recall and see persistent progress in a short session without reading full official docs.

## 3. Deferred backlog — do not implement during this MVP

| ID | Priority | Task | Dependency |
|---|---|---|---|
| F-10 | P1 | Quiz UI: MCQ, Code Output, wrong queue, report | B-11 |
| F-11 | P1 | Interview Sprint configuration/planning UI | B-12 |
| F-12 | P1 | Imported draft-question listing and review/publish UI | B-13 |
| F-13 | P1 | Full-text search and technology-version filter | B-14 |
| F-14 | P2 | AI Mock Interview and open-answer assessment | B-15 |
| F-15 | P2 | PWA + IndexedDB + outbox replay and conflict policy | B-16 |

## 4. API contract discipline across separate repos

1. Backend publishes **versioned** OpenAPI JSON. Frontend pins its exact version in `contracts/openapi.json` and regenerates TS.
2. Do not fetch an unpinned, potentially changing live schema on every FE CI run; the snapshot makes builds reproducible.
3. Breaking changes require a new API version or a coordinated compatibility window. Never hide missing fields behind invented local fallback values.
4. Mock fixtures must match one specific OpenAPI snapshot, not verbal assumptions.
5. Backend alone determines due dates/review intervals; FE only formats server-provided timestamps.

## 5. Command reference (only after corresponding scripts exist)

```bash
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test:unit
pnpm api:check
pnpm build
pnpm test:e2e
```

Create required scripts during bootstrap or the relevant later step. Do not report `passed` for commands that were never run. Unit tests may use mocks when Backend is unavailable; clearly mark actual integration tests blocked until a real API exists.

## 6. Definition of Done for any F-xx task

- [ ] Only the intended FE behavior changed; no duplicate API/business/FSRS logic.
- [ ] Appropriate component/unit tests and loading/empty/error/accessibility coverage exist.
- [ ] Generated TS agrees with pinned OpenAPI after any contract change.
- [ ] `git diff` and real check outcomes are reported; unavailable Backend is not concealed behind mocks.
- [ ] Nontrivial design decisions have a concise note in `docs/` or ADR, without commentary that merely restates obvious code.

**Agent completion report format:** `Task ID / changed files / rendered behavior / contract impact / tests actually run / blocked checks / required Backend follow-up`.

## 7. First AI agent instruction

> Implement **F-01 — Bootstrap Next.js and quality tooling** only, following `AGENTS.md` and this Implementation Plan. First inspect `git status` and existing files. Do not invent Backend API behavior, add P1/P2 features, or create a user database in Frontend. Set up the minimal structure, lint/type/unit/build/CI, and initial shell. Report actual check results and changed files. Do not begin F-02 until instructed.
