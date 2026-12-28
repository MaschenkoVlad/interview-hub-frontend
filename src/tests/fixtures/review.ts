import type { components } from "../../shared/api/generated/openapi";
import { catalogQuestionsFixture } from "./catalog";

// MOCK ONLY F-06: synthetic queue/date, not real scheduling or learning history.
export const dueReviewsFixture = {
  items: catalogQuestionsFixture.slice(0, 2).map((question) => ({
    question,
    dueAt: "2026-12-18T08:00:00Z",
  })),
} satisfies components["schemas"]["DueReviewQueue"];

export const mockNextDueAt = "2026-12-20T15:30:00+02:00";

export function confirmedGradeFixture(
  input: components["schemas"]["GradeReviewInput"],
) {
  return {
    ...input,
    nextDueAt: mockNextDueAt,
  } satisfies components["schemas"]["GradeReviewResult"];
}

export const reviewConflictFixture = {
  error: {
    code: "MOCK_ONLY_F06_CONFLICT",
    message: "Private conflict diagnostic",
  },
  requestId: "mock-f06-correlation-id",
} satisfies components["schemas"]["ErrorEnvelope"];
