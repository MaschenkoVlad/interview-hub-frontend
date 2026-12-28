import type { Client } from "openapi-fetch";

import { ApiError } from "@/shared/api/errors";
import type { components, paths } from "@/shared/api/generated/openapi";

export type DueReviewQueue = components["schemas"]["DueReviewQueue"];
export type GradeReviewInput = components["schemas"]["GradeReviewInput"];
export type GradeReviewResult = components["schemas"]["GradeReviewResult"];
export type ReviewRating = components["schemas"]["ReviewRating"];

export async function getDueReviews(api: Client<paths>, signal?: AbortSignal) {
  const { data } = await api.GET("/api/v1/reviews/due", { signal });
  if (!data) throw new Error("Missing due queue response");
  return data;
}

/** Confirm only the requested action and a server-supplied, zoned timestamp. */
export async function gradeReview(api: Client<paths>, input: GradeReviewInput) {
  const { data } = await api.POST("/api/v1/reviews/grade", { body: input });
  if (
    !data ||
    data.questionId !== input.questionId ||
    data.requestId !== input.requestId ||
    data.rating !== input.rating ||
    typeof data.nextDueAt !== "string" ||
    !/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(data.nextDueAt) ||
    !Number.isFinite(Date.parse(data.nextDueAt))
  ) {
    throw new ApiError("The API did not confirm the requested review.", {
      kind: "invalid-response",
      code: "INVALID_GRADE_RESPONSE",
    });
  }
  return data;
}
