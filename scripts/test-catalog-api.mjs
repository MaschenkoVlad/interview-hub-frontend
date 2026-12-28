import { createServer } from "node:http";
import { setTimeout } from "node:timers/promises";

import {
  catalogQuestionsFixture,
  errorFixtures,
  questionDetailFixture,
  topicFixture,
  trackFixture,
} from "../src/tests/fixtures/catalog.ts";

// Test-only HTTP fixture for Next.js server fetches. Never started by dev/start.
// Scenarios are isolated by resource id, including separate desktop/mobile retries.
const failedTopics = new Set();
const failedQuestions = new Set();
const server = createServer(async (request, response) => {
  const url = new URL(request.url, "http://127.0.0.1:3201");
  const send = (status, body) => {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(JSON.stringify(body));
  };
  if (url.pathname === "/health") return send(200, { mode: "MOCK_ONLY_F04" });
  if (url.pathname === "/api/v1/tracks")
    return send(200, [
      trackFixture,
      {
        ...trackFixture,
        id: "mock-empty-track",
        slug: "mock-empty-track",
        title: "MOCK_ONLY_F04 empty track",
        topicIds: [],
      },
    ]);
  if (url.pathname === "/api/v1/topics") return send(200, [topicFixture]);
  if (url.pathname.startsWith("/api/v1/topics/")) {
    const slug = decodeURIComponent(
      url.pathname.slice("/api/v1/topics/".length),
    );
    if (slug === topicFixture.slug) return send(200, topicFixture);
    if (
      slug === "mock-empty" ||
      slug === "mock-slow" ||
      slug === "mock-disconnected" ||
      slug.startsWith("mock-retry-")
    )
      return send(200, { ...topicFixture, id: slug, slug });
    return send(404, errorFixtures[404]);
  }
  if (url.pathname === "/api/v1/questions") {
    const params = url.searchParams;
    const topicId = params.get("topicId");
    // A closed socket exercises the server transport, unlike an HTTP 500.
    if (topicId === "mock-disconnected") return request.socket.destroy();
    const offset = Number(params.get("offset") ?? 0);
    const limit = Number(params.get("limit") ?? 20);
    if (
      !Number.isSafeInteger(offset) ||
      offset < 0 ||
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100
    )
      return send(422, errorFixtures[422]);
    if (topicId === "mock-slow") await setTimeout(800);
    if (topicId?.startsWith("mock-retry-") && !failedTopics.has(topicId)) {
      failedTopics.add(topicId);
      return send(500, errorFixtures[500]);
    }
    const matching =
      topicId === "mock-empty"
        ? []
        : catalogQuestionsFixture.filter(
            (question) =>
              (!params.has("difficulty") ||
                question.difficulty === params.get("difficulty")) &&
              (!params.has("priority") ||
                question.priority === params.get("priority")),
          );
    return send(200, {
      items: matching.slice(offset, offset + limit),
      total: matching.length,
      offset,
      limit,
    });
  }
  if (url.pathname.startsWith("/api/v1/questions/")) {
    const id = decodeURIComponent(
      url.pathname.slice("/api/v1/questions/".length),
    );
    if (id === "mock-question-disconnected") return request.socket.destroy();
    const summary = catalogQuestionsFixture.find(
      (question) => question.id === id,
    );
    if (id === "mock-question-slow") await setTimeout(800);
    if (id.startsWith("mock-question-retry-") && !failedQuestions.has(id)) {
      failedQuestions.add(id);
      return send(500, errorFixtures[500]);
    }
    if (
      summary ||
      id === "mock-question-slow" ||
      id.startsWith("mock-question-retry-")
    )
      return send(200, { ...questionDetailFixture, ...summary, id });
    if (id === "mock-question-no-deep")
      return send(200, {
        ...questionDetailFixture,
        id,
        answer: { ...questionDetailFixture.answer, deepDive: " \n " },
      });
  }
  return send(404, errorFixtures[404]);
});

server.listen(3201, "127.0.0.1");
for (const signal of ["SIGTERM", "SIGINT"])
  process.on(signal, () => server.close(() => process.exit(0)));
