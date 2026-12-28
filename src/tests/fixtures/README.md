# Test fixtures

`catalog.ts` contains **mock-only** placeholders, checked against generated types
from `contracts/openapi.json` version `0.0.0-mock-f07.1` (catalog DTOs unchanged
from `0.0.0-mock-f02.1`). Backend B-04 has not
published its artifact; these fixtures do not demonstrate real API compatibility.

Run `pnpm test:unit` to exercise success, empty, slow, 404/422/500, malformed,
network-error and cancelled responses through injected fetch implementations.
No Backend, worker, or development server is needed for unit tests.

F-04 adds a stable sequence of 23 synthetic question summaries for filter and
pagination checks. `pnpm test:e2e` starts `scripts/test-catalog-api.mjs` on
loopback port 3201 so Next.js Server Components can read these fixtures over
HTTP. F-05 adds a synthetic detail with independent answer depths, GFM, code
fences and unsafe markup/URLs to verify rendering and reveal. Question
empty-depth/slow/error/404/retry scenarios also remain test-only.

F-06 adds `review.ts`: generated-type-constrained due, confirmation and conflict
fixtures. Unit tests cover immutable retry UUIDs, pending/double clicks, failure
retention, cache invalidation and session progression. `e2e/review.spec.ts` uses
isolated per-browser route mocks with synthetic idempotency/event maps that
survive page reload. A lost-response scenario commits only in that mock map,
then aborts the response and verifies the original UUID is retried. No Backend
durability, FSRS, real CORS or real idempotency is claimed. Build with
`NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:3201` before running Playwright.

Do not import these fixtures into production components or copy Backend content
here. See [the API contract handoff](../../../docs/api-contract.md) before updating
the snapshot or fixtures.

F-07 adds `statistics.ts`: explicit zero and populated aggregate responses,
including an after-grade snapshot, API-defined percentages and period/timezone.
Component tests cover failed/confirmed writes with mounted statistics, retry,
invalid fields and timezone/DST transitions. Playwright uses per-test route
mocks for statistics, extends the review flow through statistics/reload, and
checks keyboard controls and a 320px viewport. These are synthetic metrics,
not evidence of B-08 aggregation correctness or real persistence.

F-08 shares the review browser mock in `e2e/support/review-contract-mock.ts` for
journey and accessibility tests. Playwright project names explicitly identify
contract mocks. Disconnected catalog/question scenarios close the fixture API
socket; browser disconnection aborts a routed API request. Whole-page axe scans
use these same typed fixtures. See [onboarding](../../../docs/onboarding.md) for
reports and the separate, still-blocked real Backend checks.
