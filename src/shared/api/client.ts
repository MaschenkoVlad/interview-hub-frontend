import { validateApiOrigin } from "@/shared/api/config";
import {
  createApiClient,
  type ApiClientOptions,
} from "@/shared/api/create-client";

export function createBrowserApiClient(options?: ApiClientOptions) {
  return createApiClient(
    validateApiOrigin(
      process.env.NEXT_PUBLIC_API_BASE_URL,
      "NEXT_PUBLIC_API_BASE_URL",
    ),
    options,
  );
}
