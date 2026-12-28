# Frontend onboarding and verification

This is the independent `interview-hub-frontend` repository. Use Node.js 26.13.1
and pnpm 11.15.1, pinned in `.nvmrc` and `package.json`. Run commands below from
this repository's root.

## Install and start

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open <http://127.0.0.1:3000>. To connect an API, create `.env.local` from
`.env.example` only when no local configuration already exists:

```dotenv
API_INTERNAL_URL=http://127.0.0.1:8000
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
```

Use origins without `/api/v1`; paths come from OpenAPI. `API_INTERNAL_URL` is
server-only. `NEXT_PUBLIC_API_BASE_URL` is browser-visible and embedded during
build. Changing it for a production run requires rebuilding. Both servers bind
to loopback by default. Missing configuration or unavailable API produces
recoverable errors; no test content fills production screens.

## Work across two repositories

`interview-hub-backend` owns FastAPI, content, migrations, the local profile,
PostgreSQL, FSRS and aggregates. Start it and apply its migrations using its own
documented commands in its own checkout. Frontend neither runs those commands
nor reads Backend content or database files; the repositories need no shared
parent directory or workspace.

Backend must allow the exact browser origin (`http://127.0.0.1:3000` by default).
`localhost` is a different origin. A successful server-side catalog read does
not verify browser CORS for review/statistics. Use a dedicated test profile for
integration writes, with Backend-owned setup and cleanup.

The current snapshot is **mock-only `0.0.0-mock-f07.1`**. A versioned B-04/B-07/B-08
artifact and compatible running Backend with migrations/test profile are still
required. G1/G2/G3 and real integration acceptance remain open. See
[API provenance and assumptions](api-contract.md).

## Update the pinned OpenAPI

1. Obtain an immutable release/CI OpenAPI artifact from Backend; record its URL,
   version/commit and checksum in `docs/api-contract.md`.
2. Review the difference from `contracts/openapi.json`. Coordinate breaking
   changes before replacing it; missing fields must not become invented fallbacks.
3. Replace the snapshot with that artifact and run `pnpm api:generate`. Never
   edit `src/shared/api/generated/openapi.ts` or duplicate Backend DTOs manually.
4. Update typed fixtures/consumers for the agreed contract. Run `pnpm api:check`
   and the complete frontend checks below. CI checks the pinned file; it never
   downloads a changing live schema.
5. Verify the actual API independently, including browser CORS and persistence.
   Record Backend artifact/commit, profile, executed scenarios and actual results
   separately from contract-mock results before closing integration gates.

## Reproduce the CI checks

```sh
pnpm install --frozen-lockfile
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

On Linux CI, install Chromium and system libraries with
`pnpm exec playwright install --with-deps chromium`. The production build must
target port 3201 for these tests; rebuild with the real Backend origin afterwards.
Playwright manages the frontend on **3100** and fixture API on **3201**; keep both
ports free. Existing servers are never reused. No Backend or secrets are needed.

| Suite                        | What it verifies                                                                                                                                     | Data source                                                          |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Vitest / RTL                 | Reveal/depth, grading/retry UUID, invalidation, error states, ARIA relationships, safe Markdown and timezone formatting                              | Typed fixtures and injected fetch                                    |
| Playwright `contract-mock-*` | Track/topic → question → reveal → grade → due → statistics → reload, 404, network recovery, duplicate submission, keyboard, narrow viewports and XSS | Loopback catalog fixture server plus isolated browser route mocks    |
| Playwright axe scans         | Loaded pages, answer depths, review transitions, empty/error/404 and mobile navigation                                                               | The same production build and explicit contract mocks                |
| Real integration             | Actual DTO compatibility, idempotency, database persistence, aggregates, migrations and browser CORS                                                 | Separate compatible Backend and dedicated profile; currently blocked |

`scripts/test-catalog-api.mjs` serves only synthetic content to Next.js Server
Components. Its disconnected-resource scenarios close the API socket without
stopping the frontend. `e2e/support/review-contract-mock.ts` keeps simulated events
in an isolated per-test map; browser reload retains that map, not database state.
Route mocks do not prove CORS. These tests cannot be converted into real Backend
checks by changing an environment variable. There is no production mock switch.

## Accessibility and failure reports

`e2e/accessibility.spec.ts` runs the default axe rules against whole pages, with
no rule exclusions. The exact dev dependency is `@axe-core/playwright`; it runs
browser checks for contrast, names and ARIA alongside explicit keyboard/focus
tests. Scans run on desktop and at 320px mobile width. Existing suites also cover
the regular mobile device viewport, code scrolling and Markdown XSS.

To run only the accessibility suite after building:

```sh
pnpm test:e2e e2e/accessibility.spec.ts
pnpm exec playwright show-report
```

The HTML report identifies contract-mock projects. Each axe scan attaches JSON
with violations, incomplete checks and passed rule IDs; incomplete checks require
human assessment. Failed tests retain screenshots/traces. GitHub Actions uploads
`playwright-report/` and `test-results/` as `frontend-contract-mock-playwright`
with seven-day retention, including on failure. Reports remain Git-ignored.

Automated scans and keyboard tests do not certify accessibility or replace
screen-reader/user testing. Real integration and hosted CI outcomes must be
reported separately; a green local mock run proves only frontend behavior against
the pinned fixture. F-09 release-readiness work is a separate task.

The setup follows Playwright's [accessibility testing guide](https://playwright.dev/docs/accessibility-testing)
and [CI report guidance](https://playwright.dev/docs/ci-intro).
