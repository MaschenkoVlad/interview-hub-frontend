import type { components } from "../../shared/api/generated/openapi";
import { topicFixture } from "./catalog";

// MOCK ONLY F-07: explicit synthetic aggregates, never production history.
export const emptyStatisticsFixture = {
  dueCount: 0,
  attempts: 0,
  ratingDistribution: { again: 0, hard: 0, good: 0, easy: 0 },
  reviewedQuestions: 0,
  totalQuestions: 23,
  coveragePercent: 0,
  topics: [
    {
      topicId: topicFixture.id,
      slug: topicFixture.slug,
      title: topicFixture.title,
      reviewedQuestions: 0,
      totalQuestions: 23,
      coveragePercent: 0,
    },
  ],
  reportingInterval: {
    start: "2026-12-01T22:00:00Z",
    end: "2026-12-18T22:00:00Z",
  },
  profileTimezone: "Europe/Kyiv",
} satisfies components["schemas"]["StatisticsOverview"];

export const statisticsFixture = {
  ...emptyStatisticsFixture,
  dueCount: 2,
  attempts: 7,
  ratingDistribution: { again: 1, hard: 2, good: 3, easy: 1 },
  reviewedQuestions: 4,
  coveragePercent: 17.4,
  topics: [
    {
      ...emptyStatisticsFixture.topics[0],
      reviewedQuestions: 4,
      coveragePercent: 17.4,
    },
  ],
} satisfies components["schemas"]["StatisticsOverview"];

export const afterGradeStatisticsFixture = {
  ...statisticsFixture,
  dueCount: 1,
  attempts: 8,
  ratingDistribution: { again: 1, hard: 2, good: 4, easy: 1 },
} satisfies components["schemas"]["StatisticsOverview"];
