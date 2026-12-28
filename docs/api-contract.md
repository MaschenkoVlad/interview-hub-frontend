# API contract and mock-only handoffs

F-02 provides typed transport and test fixtures. **Gate G1 remains open:** Backend
B-04 has not published its versioned OpenAPI artifact. The user approved the
temporary catalog mock-only contract on 2026-12-17 and explicitly approved its
F-06 review and F-07 statistics extensions on 2026-12-18. Gate G3 also remains open. Passing these checks proves frontend
consistency with that fixture, not compatibility with a running Backend.

## Pinned source and scope

- Snapshot: [`contracts/openapi.json`](../contracts/openapi.json).
- Status: `mock-only`, also recorded in `x-contract-status` and generated output.
- Version: `0.0.0-mock-f07.1` (frontend handoff fixture, not a Backend release;
  additive statistics extension of `0.0.0-mock-f06.1`; catalog/review DTOs unchanged).
- Source: illustrative DTOs and catalog routes in
  [`architecture.md`](architecture.md), `AGENTS.md`, and F-02 in
  [`implementation-plan.md`](implementation-plan.md).
- Backend artifact URL/version/commit: **not available**.
- Integrity: the generated header records the snapshot's SHA-256; CI checks it
  along with the complete generated output.

The fixture describes `GET /api/v1/tracks`, `/topics`, `/topics/{slug}`,
`/questions`, `/questions/{id}`, `/reviews/due`, `/statistics/overview`, and `POST /reviews/grade`.
Track/topic shapes, list envelopes, filters,
pagination bounds, and error codes are **provisional**. They must be reconciled
with B-04 before real integration. Review assumptions require B-07/B-08 handoff.
Statistics assumptions require B-08 handoff. No quiz endpoints or scheduling rules exist in this snapshot.

The proposed wire format uses camelCase. Questions use string IDs, separate
`answer.quick` / `answer.standard` / optional `answer.deepDive`, and `sourceLinks`.
Question pages use `items`, `total`, `offset`, and `limit`; filters are `topicId`,
`priority`, and `difficulty`. These are mock assumptions, not confirmed Backend
capabilities. The fixtures contain placeholders only, no copied learning content.

## Generation and Backend handoff

```sh
pnpm api:generate
pnpm api:check
```

`openapi-typescript` generates `src/shared/api/generated/openapi.ts`. The script
uses the pinned dependency versions, stable ordering, and repository Prettier
configuration. It accepts only a self-contained snapshot with local `$ref`s and
does not download a live schema during generation or CI. `api:check` compares in
memory without rewriting files and exits unsuccessfully for stale/missing output.
Never edit generated definitions or create parallel handwritten DTOs.

When B-04 is published:

1. Obtain a specific immutable Backend release/CI OpenAPI artifact. Record its
   URL, release/version or commit, and checksum here.
2. Review differences against this explicitly provisional contract. Coordinate
   breaking changes with Backend; do not silently adapt production behavior.
3. Replace `contracts/openapi.json` with that artifact without inventing fields or
   editing the Backend repository. Replace this provenance/status information.
4. Run generation, update typed test fixtures against the published contract, and
   run `api:check`, typecheck, unit tests, lint, formatting, and production build.
5. Verify actual responses and CORS against Backend before closing Gate G1.

## Browser and server clients

`src/shared/api/client.ts` exports `createBrowserApiClient()` and reads only
`NEXT_PUBLIC_API_BASE_URL`. `server-client.ts` exports `createServerApiClient()`
and reads only `API_INTERNAL_URL`; its `server-only` import blocks use from a
Next.js Client Component. Neither client reads environment values on module import.
Configuration is validated when the client is created, so the static home page
still starts independently without Backend or an environment file.

Both variables must be absolute HTTP(S) **origins**, such as
`http://127.0.0.1:8000`; a trailing slash is accepted. Credentials, non-root paths,
queries, and fragments are rejected. `/api/v1` belongs to generated paths and must
not be appended to the environment values. Missing settings fail explicitly, with
no fallback from public to private configuration. Errors do not echo URL values.

```ts
import { createBrowserApiClient } from "@/shared/api/client";

const api = createBrowserApiClient();
const { data } = await api.GET("/api/v1/questions/{id}", {
  params: { path: { id: questionId } },
  signal: abortController.signal,
});
```

Use the server factory in a Server Component. Clients use `openapi-fetch` with
`Accept: application/json`, `cache: "no-store"`, and `credentials: "omit"` by
default. A server factory creates a fresh client; no global mutable server client
or cross-profile response cache is introduced. There is no automatic retry.
Consumers can supply a fetch implementation for isolated tests.

Browser calls go directly to Backend. Backend must allow the exact frontend
origin, including its port (for example, `http://127.0.0.1:3000`). `localhost` and
`127.0.0.1` are different origins. No Next.js proxy, wildcard CORS, `no-cors`, or
credential workaround is included. Real CORS verification is blocked on Backend.

## Error contract

Transport middleware rejects HTTP/network failures with `ApiError`, suitable for
future query functions that must reject on failure. Successful calls keep the
standard `openapi-fetch` `{ data, response }` shape. Handle errors with `catch` and
`instanceof ApiError`; do not interpret a rejected request as saved state.

| Failure                                                                 | Normalized fields                                                                  |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| Valid `{ error: { code, message, details? }, requestId }`               | `kind: "http"`, HTTP `status`, unchanged `code`, `message`, `details`, `requestId` |
| HTTP error with HTML, missing body, malformed envelope, or unknown JSON | `kind: "http"`, actual `status`, `code: "HTTP_ERROR"`, safe message                |
| Network or browser CORS failure                                         | `kind: "network"`, `code: "NETWORK_ERROR"`, no invented HTTP status                |
| Successful status with invalid JSON                                     | `kind: "invalid-response"`, actual `status`, `code: "INVALID_RESPONSE"`            |
| Aborted request                                                         | Original `AbortError`; not presented as a retryable network outage                 |

The envelope guard derives its type from generated OpenAPI and validates unknown
error JSON before accessing it. Unrecognized responses never expose raw gateway
diagnostics. Transport checks JSON syntax, not every successful DTO field or
domain rule; compile-time types are not runtime schema validation.

## Fixtures and checks

[`src/tests/fixtures/catalog.ts`](../src/tests/fixtures/catalog.ts) contains
`MOCK_ONLY_F02` placeholders constrained with `satisfies` and generated response
types (catalog shapes are unchanged in F-06). Tests inject fetch responses; no mock server or browser worker is needed.
There is no production mock toggle or runtime fixture import.
`pnpm test:unit` runs independently of Backend and covers 200, empty,
pending, 404/422/500, malformed responses, network failure, cancellation, and
browser/server configuration isolation.

```sh
pnpm api:check:browser
pnpm build
pnpm api:check:browser --production
```

The browser check uses the existing Vite dependency to bundle the browser API
entry, even while no application route uses it. It rejects `server-only`, tests,
or snapshot imports and checks for the private environment name/value and fixture
markers. `--production` also scans the built Next.js browser JavaScript/source
maps. ESLint prevents application source from importing test fixture directories.
CI runs codegen consistency and the browser check alongside the existing checks.

Dependencies are limited to the architecture's `openapi-fetch` (runtime typed
transport), `openapi-typescript` (development codegen), and `server-only`
(server/client import boundary). Typed fixtures avoid another mocking dependency.

## F-04 catalog consumption (provisional)

F-04 uses the existing snapshot unchanged. `/tracks` fetches both `/api/v1/tracks`
and `/api/v1/topics` on the server. Its `track=<slug>` URL parameter selects topics
using the returned `Track.topicIds`; it is not an invented Backend role filter.
The two list endpoints have no pagination/filter parameters in this snapshot.

`/topics/[slug]` fetches `/api/v1/topics/{slug}` before requesting questions.
The returned `Topic.id` supplies `/api/v1/questions?topicId=...`; the route slug is
the shareable topic selection. A caller-supplied `topicId` query parameter cannot
override that resource. Priority/difficulty and pagination live in URL query
parameters:

| Parameter    | Allowed values / behavior                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------- |
| `priority`   | `core`, `important`, `advanced`, `optional`; omitted means any                                     |
| `difficulty` | `junior`, `middle`, `senior`; omitted means any                                                    |
| `limit`      | Integer 1–100, default 20; numeric values are clamped to the bounds                                |
| `offset`     | Nonnegative safe integer, default 0; capped below `MAX_SAFE_INTEGER` to allow adding a page window |

Unknown enums, repeated parameters, malformed numbers, and unsafe integers use
the defaults; unrelated query parameters are not sent to Backend. Applying or
resetting filters returns to offset 0. Pagination preserves the filters and uses
the response's `offset` and `limit`, without local sorting or deduplication.
An empty/out-of-range page has explicit recovery controls. Backend must provide
stable ordering for repeatable offset pagination; the provisional snapshot does
not guarantee an ordering key. Tests prove traversal only against stable mocks.

Question cards use stable IDs for links and display only supplied difficulty,
priority, and estimated minutes. **Historical difficulty has no field in the
snapshot**, so no history metric is inferred. A Backend-owned field and a
coordinated artifact update are required before showing it.

Catalog reads remain uncached (`no-store`), server-only, with no Next.js proxy or
new dependency. Expected failures render safe inline feedback; retry refreshes
the current URL without clearing filters. Only a 404 from the topic resource
triggers the topic not-found view. A missing question-list endpoint stays an API
error. No question-detail/answer endpoint is called by F-04.

`scripts/test-catalog-api.mjs` serves typed, labeled synthetic fixtures only during
Playwright runs on loopback port 3201. It supports empty, slow, missing-topic and
retry scenarios so RSC requests can be tested without a Backend. It is not loaded
by `dev`, `start`, or production source. Real B-04 response compatibility,
ordering, and browser CORS verification remain blocked under Gate G1.

Implementation follows the official [OpenAPI Node API](https://openapi-ts.dev/node),
[middleware API](https://openapi-ts.dev/openapi-fetch/middleware-auth), and
[Next.js server-only boundary](https://nextjs.org/docs/app/getting-started/server-and-client-components#preventing-environment-poisoning).

## F-05 question consumption (provisional)

`/questions/[id]` now reads `GET /api/v1/questions/{id}` through the server client,
with an encoded stable ID and `no-store`. It uses the existing generated
`QuestionDetail`: title, supplied metadata, `answer.quick`, `answer.standard`,
optional `answer.deepDive`, `contentRevision`, and `sourceLinks`. The pinned JSON
and generated types are unchanged. Only a detail-resource 404 invokes not-found;
network/422/500/invalid-JSON failures keep the URL and offer safe retry feedback.

**Missing contract fields:** Code Examples, Pitfalls and Senior Notes have no
structured fields in this snapshot. They remain an unfinished F-05 item pending
Backend ownership and a versioned artifact. No parallel DTO, local learning
content, inferred Markdown sections or provisional schema expansion is added.
Fenced code inside the existing answer sections is supported. The versioned
B-04 artifact, 3–5 published cards, actual response compatibility and CORS checks
are still required before full G2 acceptance; G1 remains open.

The existing Playwright fixture server also exposes synthetic question details
for hidden/reveal/depth, XSS, code, empty optional depth, loading, 404 and retry
checks. These fixtures remain test-only. Reveal/depth changes make no API writes;
F-06 adds the separate explicit grading action described below.

## F-06 review consumption (explicitly approved mock-only extension)

The user approved this temporary extension on 2026-12-18 after inspection showed
that no versioned B-07/B-08 artifact was available. It is **not** a Backend API
release or evidence that the endpoints exist. Catalog schemas/paths are unchanged.
All review types are generated from the pinned snapshot; there are no parallel DTOs.

Provisional assumptions requiring Backend confirmation:

- `GET /api/v1/reviews/due` returns `{ items: [{ question: QuestionSummary,
dueAt: <zoned ISO timestamp> }] }`. This is the complete ordered queue for the
  configured local profile, without pagination. Frontend preserves its order
  and does not calculate eligibility or future intervals.
- `POST /api/v1/reviews/grade` accepts `{ questionId, rating, requestId }`.
  A successful response is `{ questionId, rating, requestId, nextDueAt }`.
  Ratings are `again | hard | good | easy`; `requestId` is a UUID.
  The frontend checks the echoed action and a parseable, zoned `nextDueAt` before
  displaying confirmation. It formats that timestamp in the browser timezone,
  explicitly labeled; no profile-timezone field is assumed.
- Replaying the same UUID and payload returns the original successful result.
  Reusing a UUID with a different payload yields 409. These are mock semantics,
  **not verified server behavior**. 409/404/422/500 use the existing error envelope.
  No conflict-specific resolution endpoint or automatic replacement UUID is assumed.
- F-06 added no statistics DTO/endpoint; F-07 adds it below. Confirmed grading invalidates
  `['statistics', 'overview']`, alongside due and the relevant question cache.
  F-07 additionally tests refetching mounted statistics after confirmed grading.

Browser reads/writes use the public origin directly, `no-store`, and the existing
error normalization. Requests use TanStack Query, with explicit manual retries.
One intended action owns one immutable payload/UUID across failures and retries;
409 never creates a replacement event automatically. There is no optimistic
removal or history increment. A refresh of due data cannot confirm a failed write.

`src/tests/fixtures/review.ts` and per-browser Playwright route mocks are the only
synthetic review data. The mock event map survives page reload within each test
and simulates a committed write with a lost response. This checks frontend retry
behavior, not database durability, FSRS, actual idempotency or browser CORS.
The application has no production fixture fallback. A full reload/navigation
away discards an unresolved in-memory intent; durable outbox/replay remains P2.

Before closing G3, obtain a versioned B-07/B-08 artifact (including compatible
catalog shapes), coordinate any breaking differences, replace this snapshot and
fixtures, regenerate types, and verify real responses, conflicts, idempotency,
restart/refresh persistence and CORS against a dedicated Backend test profile.
The catalog has no `unreviewed` filter: the empty-queue link opens `/tracks` for
choosing new questions without claiming that particular cards are unstudied.

## F-07 statistics (explicitly approved mock-only extension)

On 2026-12-18 the user explicitly approved a temporary statistics contract after
inspection found no B-08 artifact or statistics schema. Version
`0.0.0-mock-f07.1` adds only `GET /api/v1/statistics/overview` and its schemas;
existing paths/models are preserved. All types are generated from this snapshot.
These assumptions must be reconciled with a versioned B-08 artifact:

| Field                                 | Provisional meaning owned by Backend                                                      |
| ------------------------------------- | ----------------------------------------------------------------------------------------- |
| `dueCount`                            | Questions currently due for the configured profile                                        |
| `attempts`                            | Confirmed recall-rating events in `reportingInterval`; not quiz attempts                  |
| `ratingDistribution`                  | Counts for `again`, `hard`, `good`, `easy` in the same period                             |
| `reviewedQuestions`, `totalQuestions` | Available questions reviewed at least once across all history, and available catalog size |
| `coveragePercent`                     | API-calculated coverage (0–100); `null` for an empty catalog                              |
| `topics`                              | Topic ID, slug, title and the same lifetime coverage fields per topic                     |
| `reportingInterval`                   | Timezone-aware `start` inclusive / `end` exclusive instants, selected by Backend          |
| `profileTimezone`                     | Configured profile IANA zone, e.g. `Europe/Kyiv`                                          |

No client filters, period selection, trends or weak-topic classification are
assumed. Frontend does not sum ratings, derive percentages or subtract counters.
It validates required display fields and timestamps/zone; missing/invalid data
is a recoverable error, never a fallback zero. Runtime guards check shapes and
representable ranges, not Backend aggregation consistency/business rules.
Percentages preserve API precision. No denominator produces an unavailable label.

Both screens use the same TanStack Query key `['statistics', 'overview']` and the
browser client with `no-store`, no automatic retries and no offline request queue.
Confirmed grading invalidates this key; failed grading and reveal do not change
statistics. Refreshing cached values is visibly labeled, and failed refresh hides
those values until a successful retry. Reload reads the API again. No local
history, production fixture fallback, BFF, new dependency or Backend edit exists.
Reporting times are formatted in the supplied profile zone, including date/DST
transitions. F-06 grade confirmation retains its explicitly labeled browser-zone
format because the grade response still has no profile timezone.

Before real F-07 acceptance: publish a versioned B-08 artifact, coordinate any
breaking differences, replace this provisional snapshot/fixtures, regenerate,
and verify API aggregates after grading/reload against a dedicated test profile,
including true zero history, reporting semantics, timezone and browser CORS.
