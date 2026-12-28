import type { Page } from "@playwright/test";

import type { GradeReviewInput } from "../../src/entities/review/api";
import { questionDetailFixture } from "../../src/tests/fixtures/catalog";
import {
  confirmedGradeFixture,
  dueReviewsFixture,
  reviewConflictFixture,
} from "../../src/tests/fixtures/review";
import {
  afterGradeStatisticsFixture,
  statisticsFixture,
} from "../../src/tests/fixtures/statistics";

// Per-browser contract mock: state survives reload, never shared between tests.
// These events/date are synthetic; this is not proof of Backend persistence/FSRS.
export async function mockReviews(
  page: Page,
  {
    loseFirstResponse = false,
    initiallyEmpty = false,
    firstDueError = false,
  } = {},
) {
  const actions: GradeReviewInput[] = [];
  const events = new Map<string, GradeReviewInput>();
  let dueReads = 0;
  await page.route("http://127.0.0.1:3201/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const headers = { "access-control-allow-origin": "http://127.0.0.1:3100" };
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, headers, json: body });
    if (path.endsWith("/statistics/overview")) {
      return json(
        events.size === 0
          ? statisticsFixture
          : {
              ...afterGradeStatisticsFixture,
              ratingDistribution: {
                ...statisticsFixture.ratingDistribution,
                hard: 3,
              },
            },
      );
    }
    if (path.endsWith("/reviews/due")) {
      dueReads++;
      if (firstDueError && dueReads === 1)
        return json(reviewConflictFixture, 500);
      return json({
        items: initiallyEmpty
          ? []
          : dueReviewsFixture.items.filter(
              ({ question }) =>
                ![...events.values()].some(
                  (event) => event.questionId === question.id,
                ),
            ),
      });
    }
    if (path.endsWith("/reviews/grade")) {
      const input: GradeReviewInput = request.postDataJSON();
      actions.push(input);
      const existing = events.get(input.requestId);
      if (
        existing &&
        (existing.questionId !== input.questionId ||
          existing.rating !== input.rating)
      )
        return json(reviewConflictFixture, 409);
      events.set(input.requestId, input);
      if (loseFirstResponse && actions.length === 1)
        return route.abort("failed");
      return json(confirmedGradeFixture(input));
    }
    if (path.includes("/questions/")) {
      const id = decodeURIComponent(path.split("/").at(-1)!);
      const summary = dueReviewsFixture.items.find(
        ({ question }) => question.id === id,
      )?.question;
      return json({ ...questionDetailFixture, ...summary, id });
    }
    return route.continue();
  });
  return { actions, events };
}
