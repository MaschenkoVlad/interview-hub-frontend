import type { components } from "@/shared/api/generated/openapi";

type ErrorEnvelope = components["schemas"]["ErrorEnvelope"];

/** Transport errors only; domain error codes/details remain backend-owned. */
export class ApiError extends Error {
  readonly kind: "http" | "network" | "invalid-response";
  readonly status?: number;
  readonly code: string;
  readonly requestId?: string;
  readonly details?: ErrorEnvelope["error"]["details"];

  constructor(
    message: string,
    options: {
      kind: ApiError["kind"];
      code: string;
      status?: number;
      requestId?: string;
      details?: ErrorEnvelope["error"]["details"];
    },
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = options.kind;
    this.status = options.status;
    this.code = options.code;
    this.requestId = options.requestId;
    this.details = options.details;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isErrorEnvelope(value: unknown): value is ErrorEnvelope {
  return (
    isRecord(value) &&
    typeof value.requestId === "string" &&
    isRecord(value.error) &&
    typeof value.error.code === "string" &&
    typeof value.error.message === "string"
  );
}

export function normalizeHttpError(status: number, body: unknown): ApiError {
  if (isErrorEnvelope(body)) {
    return new ApiError(body.error.message, {
      kind: "http",
      status,
      code: body.error.code,
      requestId: body.requestId,
      details: body.error.details,
    });
  }

  // Never surface an HTML gateway page or an unrecognized payload as a message.
  return new ApiError(`API request failed (HTTP ${status}).`, {
    kind: "http",
    status,
    code: "HTTP_ERROR",
  });
}
