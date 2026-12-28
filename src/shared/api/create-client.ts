import createClient, { type ClientOptions } from "openapi-fetch";

import { ApiError, normalizeHttpError } from "@/shared/api/errors";
import type { paths } from "@/shared/api/generated/openapi";

export type ApiClientOptions = Pick<ClientOptions, "fetch">;

/** Shared transport; callers use client.ts or server-client.ts for configuration.
 * HTTP/network failures reject with ApiError; cancellations remain AbortError.
 * No automatic retry or response caching. See docs/api-contract.md.
 */
export function createApiClient(
  baseUrl: string,
  options: ApiClientOptions = {},
) {
  const client = createClient<paths>({
    baseUrl,
    fetch: options.fetch,
    cache: "no-store",
    credentials: "omit",
    headers: { Accept: "application/json" },
  });

  client.use({
    onError({ error }) {
      if (error instanceof Error && error.name === "AbortError") return;
      return new ApiError("Unable to reach the API. Please retry.", {
        kind: "network",
        code: "NETWORK_ERROR",
      });
    },
    async onResponse({ response }) {
      if (!response.ok) {
        const body: unknown = await response.json().catch((error: unknown) => {
          if (error instanceof Error && error.name === "AbortError")
            throw error;
          return undefined;
        });
        throw normalizeHttpError(response.status, body);
      }

      // Catch malformed JSON here, before openapi-fetch parses successful data.
      // This checks transport syntax, not the backend's domain rules or DTOs.
      if (response.status !== 204) {
        try {
          await response.clone().json();
        } catch (error) {
          if (error instanceof Error && error.name === "AbortError")
            throw error;
          throw new ApiError("The API returned invalid JSON.", {
            kind: "invalid-response",
            code: "INVALID_RESPONSE",
            status: response.status,
          });
        }
      }
    },
  });

  return client;
}
