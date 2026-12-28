# Interview Hub Frontend

Independent Next.js App Router application for short interview-preparation
sessions. F-01 provides the runnable foundation; F-02 adds typed API transport,
code generation, and test-only fixtures. F-03 adds the responsive application
shell. F-04 connects `/tracks` and `/topics/[slug]` to typed catalog reads, URL
filters, and pagination. F-05 adds question reads, answer reveal, depth tabs and
safe Markdown with code highlighting/copy. F-06 adds daily review sessions and
retry-safe recall ratings on both review and question screens. F-07 adds dashboard
and statistics views of API aggregates, reporting intervals and profile timezone.
`/` opens `/dashboard`; settings remain an explicit placeholder.
**The contract is temporarily mock-only; G1/G2/G3 await Backend handoff.** Real
Backend compatibility, structured Code Examples/Pitfalls/Senior Notes and
real B-08 statistics verification remain pending. F-08 adds explicit contract-mock
E2E/accessibility quality gates and CI reports; real integration remains separate.

## Prerequisites and startup

- Node.js **26.13.1** (pinned in `.nvmrc`; `nvm use` if using nvm).
- pnpm **11.15.1**, matching `packageManager` in `package.json`.
  Install it with `npm install --global pnpm@11.15.1` if needed.

Run all commands from this repository:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://127.0.0.1:3000>. The development and production servers bind to
loopback by default. No Backend, database, environment file, or sibling checkout
is required for placeholder routes, builds, or unit tests. Catalog and question pages need
`API_INTERNAL_URL` and a compatible API; otherwise they display a recoverable
error. Review/statistics reads and all grade submissions require the browser-visible
`NEXT_PUBLIC_API_BASE_URL` and a compatible API/CORS allowlist. System fonts keep
builds independent of font downloads.

For a local production run:

```sh
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000 pnpm build
pnpm start
```

## Configuration and mock mode

`.env.example` documents the API origins:

```dotenv
API_INTERNAL_URL=http://127.0.0.1:8000
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

When using an API client, copy the example to `.env.local` without overwriting an
existing local configuration. Origins must use HTTP(S), without credentials,
paths, query parameters, or fragments; generated paths already include `/api/v1`.
Settings are validated when a client is created.
`API_INTERNAL_URL` is server-only; `NEXT_PUBLIC_*` values are public and must never
contain secrets. Local environment files are ignored by Git.

**Mocks are test-only.** Catalog and question routes call the configured server API without
fixture fallbacks or invented progress. `pnpm test:unit` uses typed fixtures with
injected fetch responses. Playwright starts an explicit mock-only HTTP API on
port **3201**, used only by its Next.js test server. No Backend is needed for
either suite. There is no browser mock switch or production fixture fallback.

Browse `/tracks?track=<slug>` to choose a direction and its API-defined topics.
`/topics/<slug>?priority=core&difficulty=middle&limit=10&offset=20` is a shareable
question list. The server resolves the topic slug to its API `topicId`; changing
filters resets pagination. Historical difficulty is absent from the current
contract and is not displayed. Question links use stable IDs and load the API detail. The answer stays hidden
until explicit reveal; Quick/Standard and a nonempty optional Deep Dive use
separate DTO sections. Markdown allows HTTPS references, disables HTML/images,
and displays code without executing it. After reveal, choose Again/Hard/Good/Easy
to submit a recall estimate. Confirmation displays the API's next review date.
Errors retain the selection and offer a retry with the same action identifier.
`/review` starts an ordered due session, advances after confirmed writes, and
reports this session's saved count. Empty queues link to new questions in the
catalog; no unstudied filter or mastery score is invented.

`/dashboard` displays the API's due count, review link and topic coverage.
`/statistics` adds recall rating counts and sample size for the API-selected period.
Coverage describes currently available questions reviewed at least once over all
history, separately from the period's attempts. Dates use the API profile timezone;
missing/invalid metrics show a retryable error, never synthetic zero history.
An actual zero response explains how to start. No charts, mastery score or local
aggregation is used. Both screens observe the cache invalidated after grading.

See [API contract and handoff](docs/api-contract.md) for the mock-only snapshot
version, client usage, error handling, CORS requirements, and the process for
pinning a published Backend artifact. Generate and verify types with:

```sh
pnpm api:generate
pnpm api:check
```

## Structure and dependencies

- `src/app`: thin Server Component catalog, question and placeholder routes, root layout, metadata, theme,
  loading/error/404 boundaries, and the `/` → `/dashboard` redirect.
- `src/widgets/app-shell`: shared topbar/sidebar, responsive navigation, active
  links and breadcrumbs. Mobile navigation supports keyboard toggling, Escape,
  and closes on navigation, including browser back/forward.
- `src/widgets/catalog`: track/topic composition, question lists, pagination,
  and recoverable API states.
- `src/widgets/question` and `src/features/answer-{reveal,depth}`: server detail
  composition, local reveal and keyboard-accessible depth tabs. The shared
  `question-study` widget composes grading without feature-to-feature imports.
- `src/widgets/review`, `src/features/review-question`, `src/entities/review`:
  queue/session composition, immutable grading intent with retry, and generated
  review API models/confirmation presentation.
- `src/widgets/statistics` and `src/entities/statistics`: shared overview query,
  safe display-field validation and presentation of API metrics on both screens.
- `src/shared/lib/profile-time.ts`: explicit timezone formatting of API instants.
- `src/shared/ui/markdown-renderer.tsx`: shared safe Markdown/GFM and fixed Shiki
  grammars; server-rendered in the standalone reader and browser-rendered in review.
- `src/entities/topic` and `src/entities/question`: typed catalog reads and
  presentation of API titles, membership, and question metadata.
- `src/features/filter-questions`: bounded URL parsing and an accessible client
  form; applied filters stay in the URL, draft fields stay in the form.
- `src/shared/ui`: local shadcn/ui Button and Card primitives, adapted for React 19,
  semantic headings, 44px button targets, placeholders, skeletons, and persistent
  inline errors with a retry action, including in-place server-data refresh.
- `src/shared/lib/utils.ts`: shadcn class composition using `clsx` and
  `tailwind-merge`; CVA and Radix Slot support button variants/composition.
- `src/shared/api`: browser/server factories, validated configuration, normalized
  errors, and generated OpenAPI types. `openapi-fetch` supplies typed requests;
  `openapi-typescript` generates types; `server-only` protects the private client.
- `contracts/openapi.json`: explicitly provisional handoff snapshot
  `0.0.0-mock-f07.1`, with a user-approved statistics extension and unchanged catalog/review DTOs.
- `src/tests`: Vitest/Testing Library setup, shell/placeholder/loading/error/404
  coverage and API fixture tests.
- `e2e`: Playwright checks against the production build and explicit catalog mock,
  on desktop/mobile Chromium: browsing, filters, pagination, refresh/history,
  retry, empty/404/loading, disconnected API sockets, keyboard focus, narrow
  viewports and whole-page axe accessibility scans.

Only layers with code are created, following
`app → widgets → features → entities → shared`. There is no shared Backend
workspace. `app/providers.tsx` supplies a per-app TanStack Query cache. The
confirmed-grade mutation removes the due card and invalidates due, statistics
and question state; it never reports optimistic history or implements scheduling.

Direct dependency versions and the pnpm lockfile are pinned. TypeScript 5.9 is
within the supported range of `eslint-config-next`; strict peer-dependency checks
reject incompatible installations. ESLint 9 is retained because Next.js's React,
import, and accessibility plugins do not yet declare ESLint 10 support; pnpm
reports its upstream deprecation warning. `pnpm-workspace.yaml` holds pnpm's
generated release-age exceptions for the pinned Next.js packages only; it does
not define a multi-package or Backend workspace. Tailwind v4 uses its PostCSS plugin and CSS
theme tokens; `components.json` maps shadcn additions into `src/shared`.

## Checks

```sh
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test:unit
pnpm api:check
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:3201 pnpm build
pnpm api:check:browser --production
pnpm exec playwright install chromium
pnpm test:e2e
```

The build command above targets the explicit E2E mock origin. Next.js embeds
`NEXT_PUBLIC_*` values at build time; rebuild with the real Backend origin before
normal use. Playwright review/statistics tests intercept browser requests with per-test
contract mocks; catalog Server Components use the loopback HTTP fixture server.
Neither test setup proves actual Backend persistence, idempotency, CORS or FSRS.

`typecheck` generates Next.js route types before `tsc`, so it works on a clean
checkout. `test:e2e` starts and stops the production server on port **3100** and
the test-only catalog API on **3201**; run `build` first and keep both ports free. On Linux, use
`pnpm exec playwright install --with-deps chromium` to install browser libraries.
Use `pnpm test:unit:watch` for unit-test watch mode and `pnpm format` for formatting.

GitHub Actions installs from the frozen lockfile and runs the same lint, format,
typecheck, unit, codegen consistency, build, browser API isolation, and Playwright
smoke checks without Backend or secrets.
Projects are named `contract-mock-*`; accessibility runs in the same required
Playwright step. The HTML report includes axe JSON attachments and failure
screenshots/traces. CI retains these in `frontend-contract-mock-playwright` for
seven days. Use `pnpm exec playwright show-report` to inspect a local run.
`@axe-core/playwright` is a pinned development-only dependency for browser
contrast/ARIA/name checks. Automated checks supplement keyboard testing and do
not certify full accessibility.
The existing design specifications are excluded from automated formatting to
preserve their original formatting. Build outputs, browser reports, and local
environment files are not versioned.

This coverage verifies the frontend shell, catalog, reader, review and statistics
against a mock-only contract, including topic → reveal → grade → due → statistics → reload and retries
after a simulated committed write with a lost response. It does not prove
compatibility with Backend, actual browser CORS or database persistence.
Topic existence is checked through the
API, including question existence. Unknown topics/questions have a catalog return link.
State placement and error feedback conventions are recorded in
[Architecture](docs/architecture.md).

See [Onboarding and verification](docs/onboarding.md) for reproducible checks,
report interpretation, the versioned OpenAPI update procedure and working with
the separate Backend repository.

## Project specifications

- [Agent instructions](AGENTS.md)
- [Implementation plan](docs/implementation-plan.md)
- [Architecture](docs/architecture.md)
- [PRD](docs/prd.md)

Tooling follows the official [Next.js installation guide](https://nextjs.org/docs/app/getting-started/installation),
[Vitest guide](https://nextjs.org/docs/app/guides/testing/vitest),
[Playwright guide](https://nextjs.org/docs/app/guides/testing/playwright), and
[shadcn/ui setup](https://ui.shadcn.com/docs/installation/next).
