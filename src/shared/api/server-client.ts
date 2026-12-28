import "server-only";

import { validateApiOrigin } from "@/shared/api/config";
import {
  createApiClient,
  type ApiClientOptions,
} from "@/shared/api/create-client";

// Per-consumer clients avoid sharing mutable request state between server users.
export function createServerApiClient(options?: ApiClientOptions) {
  return createApiClient(
    validateApiOrigin(process.env.API_INTERNAL_URL, "API_INTERNAL_URL"),
    options,
  );
}
