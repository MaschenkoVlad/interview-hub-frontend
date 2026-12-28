// @vitest-environment node
import { afterEach, expect, test, vi } from "vitest";

// Next.js enforces this marker at build time; Node unit tests have no RSC loader.
vi.mock("server-only", () => ({}));

import { createServerApiClient } from "@/shared/api/server-client";
import { emptyQuestionPageFixture } from "@/tests/fixtures/catalog";

afterEach(() => vi.unstubAllEnvs());

test("uses only the private origin and disables server response caching", async () => {
  vi.stubEnv("API_INTERNAL_URL", "http://internal-api.invalid:8000/");
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://public-api.example");
  const fetch = vi.fn(async () => Response.json(emptyQuestionPageFixture));
  const client = createServerApiClient({ fetch });
  expect((await client.GET("/api/v1/questions")).data).toEqual(
    emptyQuestionPageFixture,
  );
  expect(fetch).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      url: "http://internal-api.invalid:8000/api/v1/questions",
      cache: "no-store",
      credentials: "omit",
    }),
    undefined,
  );
  expect(createServerApiClient({ fetch })).not.toBe(client);
});

test("validates server configuration instead of falling back to the browser origin", () => {
  vi.stubEnv("API_INTERNAL_URL", undefined);
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "https://public-api.example");
  expect(() => createServerApiClient()).toThrow("API_INTERNAL_URL must be");
});
