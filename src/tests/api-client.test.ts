// @vitest-environment node
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  expectTypeOf,
  test,
  vi,
} from "vitest";

import { createBrowserApiClient } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";
import type { components } from "@/shared/api/generated/openapi";
import {
  emptyQuestionPageFixture,
  errorFixtures,
  questionFixture,
  questionPageFixture,
  topicFixture,
  trackFixture,
} from "@/tests/fixtures/catalog";

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://public-api.example/");
  vi.stubEnv("API_INTERNAL_URL", "http://private-api.invalid:8000");
});
afterEach(() => vi.unstubAllEnvs());

test("uses only the browser origin and generated path parameters", async () => {
  const fetch = vi.fn(async () => Response.json(questionFixture));
  const client = createBrowserApiClient({ fetch });
  const { data, response } = await client.GET("/api/v1/questions/{id}", {
    params: { path: { id: questionFixture.id } },
  });

  expectTypeOf(data).toExtend<
    components["schemas"]["QuestionDetail"] | undefined
  >();
  expect(data).toEqual(questionFixture);
  expect(response.status).toBe(200);
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      url: "https://public-api.example/api/v1/questions/mock-question-001",
      method: "GET",
      cache: "no-store",
      credentials: "omit",
    }),
    undefined,
  );
});

test("serializes camelCase filters and bounded pagination without changing values", async () => {
  const fetch = vi.fn(async () => Response.json(questionPageFixture));
  const client = createBrowserApiClient({ fetch });
  const { data } = await client.GET("/api/v1/questions", {
    params: {
      query: {
        topicId: "mock/topic",
        priority: "core",
        difficulty: "middle",
        offset: 0,
        limit: 20,
      },
    },
  });

  expect(data).toEqual(questionPageFixture);
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      url: "https://public-api.example/api/v1/questions?topicId=mock%2Ftopic&priority=core&difficulty=middle&offset=0&limit=20",
    }),
    undefined,
  );
});

test("returns typed tracks and topics without a live backend", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(Response.json([trackFixture]))
    .mockResolvedValueOnce(Response.json([topicFixture]))
    .mockResolvedValueOnce(Response.json(topicFixture));
  const client = createBrowserApiClient({ fetch });

  expect((await client.GET("/api/v1/tracks")).data).toEqual([trackFixture]);
  expect((await client.GET("/api/v1/topics")).data).toEqual([topicFixture]);
  expect(
    (
      await client.GET("/api/v1/topics/{slug}", {
        params: { path: { slug: topicFixture.slug } },
      })
    ).data,
  ).toEqual(topicFixture);
});

test("preserves an empty response instead of inserting demo questions", async () => {
  const client = createBrowserApiClient({
    fetch: async () => Response.json(emptyQuestionPageFixture),
  });
  expect((await client.GET("/api/v1/questions")).data).toEqual(
    emptyQuestionPageFixture,
  );
});

test("keeps a slow response pending until the transport completes", async () => {
  const pending = Promise.withResolvers<Response>();
  const client = createBrowserApiClient({ fetch: () => pending.promise });
  const completed = vi.fn();
  const request = client.GET("/api/v1/questions").then(completed);
  await Promise.resolve();
  expect(completed).not.toHaveBeenCalled();

  pending.resolve(Response.json(questionPageFixture));
  await request;
  expect(completed).toHaveBeenCalledWith(
    expect.objectContaining({ data: questionPageFixture }),
  );
});

describe("unified failures", () => {
  test.each([404, 422, 500] as const)(
    "preserves the HTTP %i error envelope and never retries implicitly",
    async (status) => {
      const body = errorFixtures[status];
      const fetch = vi.fn(async () => Response.json(body, { status }));
      const client = createBrowserApiClient({ fetch });
      const request = client.GET("/api/v1/questions/{id}", {
        params: { path: { id: "mock-question-001" } },
      });

      await expect(request).rejects.toBeInstanceOf(ApiError);
      await expect(request).rejects.toMatchObject({
        kind: "http",
        status,
        code: body.error.code,
        message: body.error.message,
        requestId: body.requestId,
      });
      if (status === 422) {
        await expect(request).rejects.toHaveProperty(
          "details",
          errorFixtures[422].error.details,
        );
      }
      expect(fetch).toHaveBeenCalledTimes(1);
    },
  );

  test.each([
    "<html>private gateway diagnostics</html>",
    JSON.stringify({ detail: "Unrecognized FastAPI validation response" }),
    JSON.stringify({ error: { code: 1, message: "bad" }, requestId: "id" }),
    JSON.stringify({
      error: { code: "ERROR", message: "bad" },
      request_id: "snake-case",
    }),
    "null",
    "",
  ])(
    "normalizes malformed/non-JSON failures without exposing the payload (%s)",
    async (body) => {
      const client = createBrowserApiClient({
        fetch: async () => new Response(body, { status: 502 }),
      });
      await expect(client.GET("/api/v1/questions")).rejects.toMatchObject({
        kind: "http",
        status: 502,
        code: "HTTP_ERROR",
        message: "API request failed (HTTP 502).",
        requestId: undefined,
        details: undefined,
      });
    },
  );

  test("normalizes a disconnected or CORS-blocked backend without retrying", async () => {
    const fetch = vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    });
    const client = createBrowserApiClient({ fetch });
    await expect(client.GET("/api/v1/questions")).rejects.toMatchObject({
      kind: "network",
      code: "NETWORK_ERROR",
      status: undefined,
    });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  test("rejects invalid JSON even when HTTP status is 200", async () => {
    const client = createBrowserApiClient({
      fetch: async () => new Response("<html>not JSON</html>"),
    });
    await expect(client.GET("/api/v1/questions")).rejects.toMatchObject({
      kind: "invalid-response",
      code: "INVALID_RESPONSE",
      status: 200,
    });
  });

  test("forwards cancellation and preserves AbortError", async () => {
    const controller = new AbortController();
    const cancelled = new DOMException("Cancelled", "AbortError");
    const client = createBrowserApiClient({
      fetch: (request) =>
        new Promise((_resolve, reject) => {
          request.signal.addEventListener("abort", () => reject(cancelled), {
            once: true,
          });
        }),
    });
    const request = client.GET("/api/v1/questions", {
      signal: controller.signal,
    });
    controller.abort();
    await expect(request).rejects.toBe(cancelled);
  });

  test("preserves cancellation while reading an HTTP error body", async () => {
    const cancelled = new DOMException("Cancelled", "AbortError");
    const response = new Response(null, { status: 500 });
    vi.spyOn(response, "json").mockRejectedValue(cancelled);
    const client = createBrowserApiClient({ fetch: async () => response });

    await expect(client.GET("/api/v1/questions")).rejects.toBe(cancelled);
  });
});

test("does not fall back to the private origin when browser configuration is missing", () => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", undefined);
  expect(() => createBrowserApiClient()).toThrow(
    "NEXT_PUBLIC_API_BASE_URL must be",
  );
});
