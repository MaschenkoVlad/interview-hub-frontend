import type { Client } from "openapi-fetch";

import { ApiError } from "@/shared/api/errors";
import type { components, paths } from "@/shared/api/generated/openapi";
import { formatProfileTime } from "@/shared/lib/profile-time";

export type StatisticsOverview = components["schemas"]["StatisticsOverview"];

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function count(value: unknown) {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}
function coverage(value: Record<string, unknown>) {
  return (
    count(value.reviewedQuestions) &&
    count(value.totalQuestions) &&
    (value.coveragePercent === null ||
      (typeof value.coveragePercent === "number" &&
        Number.isFinite(value.coveragePercent) &&
        value.coveragePercent >= 0 &&
        value.coveragePercent <= 100))
  );
}

/** Validate display fields only. Aggregation, intervals and metric rules belong
 * to Backend; never recompute missing values. See docs/api-contract.md, F-07.
 */
function isOverview(value: unknown): value is StatisticsOverview {
  if (
    !record(value) ||
    !count(value.dueCount) ||
    !count(value.attempts) ||
    !coverage(value) ||
    !record(value.ratingDistribution) ||
    !["again", "hard", "good", "easy"].every(
      (key) =>
        record(value.ratingDistribution) &&
        count(value.ratingDistribution[key]),
    ) ||
    !Array.isArray(value.topics) ||
    !value.topics.every(
      (topic: unknown) =>
        record(topic) &&
        typeof topic.topicId === "string" &&
        typeof topic.slug === "string" &&
        typeof topic.title === "string" &&
        coverage(topic),
    ) ||
    !record(value.reportingInterval) ||
    typeof value.reportingInterval.start !== "string" ||
    typeof value.reportingInterval.end !== "string" ||
    typeof value.profileTimezone !== "string" ||
    !value.profileTimezone.trim()
  )
    return false;
  try {
    formatProfileTime(value.reportingInterval.start, value.profileTimezone);
    formatProfileTime(value.reportingInterval.end, value.profileTimezone);
    return (
      Date.parse(value.reportingInterval.start) <
      Date.parse(value.reportingInterval.end)
    );
  } catch {
    return false;
  }
}

export async function getStatisticsOverview(
  api: Client<paths>,
  signal?: AbortSignal,
) {
  const { data } = await api.GET("/api/v1/statistics/overview", { signal });
  if (!isOverview(data)) {
    throw new ApiError("Invalid statistics response", {
      kind: "invalid-response",
      code: "INVALID_STATISTICS_RESPONSE",
    });
  }
  return data;
}
