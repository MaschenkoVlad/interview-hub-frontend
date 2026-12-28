import type { components, paths } from "@/shared/api/generated/openapi";

// MOCK_ONLY_F02: synthetic transport fixtures, not published learning content.
export const topicFixture = {
  id: "mock-topic",
  slug: "mock-topic",
  title: "MOCK_ONLY_F02 topic",
} satisfies components["schemas"]["Topic"];

export const trackFixture = {
  id: "mock-track",
  slug: "mock-track",
  title: "MOCK_ONLY_F02 track",
  topicIds: [topicFixture.id],
} satisfies components["schemas"]["Track"];

export const questionSummaryFixture = {
  id: "mock-question-001",
  slug: "mock-question",
  title: "MOCK_ONLY_F02 transport example — not study material",
  topicId: topicFixture.id,
  conceptId: "mock-concept",
  difficulty: "middle",
  priority: "core",
  estimatedMinutes: 1,
} satisfies components["schemas"]["QuestionSummary"];

export const questionFixture = {
  ...questionSummaryFixture,
  contentRevision: 1,
  answer: {
    quick: "MOCK_ONLY_F02 quick placeholder.",
    standard: "MOCK_ONLY_F02 standard placeholder.",
  },
  sourceLinks: [],
} satisfies paths["/api/v1/questions/{id}"]["get"]["responses"][200]["content"]["application/json"];

export const questionPageFixture = {
  items: [questionSummaryFixture],
  total: 1,
  offset: 0,
  limit: 20,
} satisfies paths["/api/v1/questions"]["get"]["responses"][200]["content"]["application/json"];

export const emptyQuestionPageFixture = {
  items: [],
  total: 0,
  offset: 0,
  limit: 20,
} satisfies components["schemas"]["QuestionPage"];

// Stable synthetic ordering for F-04 pagination/filter checks, not learning content.
export const catalogQuestionsFixture = Array.from(
  { length: 23 },
  (_, index) => ({
    ...questionSummaryFixture,
    id: `mock-question-${String(index + 1).padStart(3, "0")}`,
    slug: `mock-question-${index + 1}`,
    title: `MOCK_ONLY_F04 question ${index + 1} — test placeholder`,
    difficulty: index % 2 === 0 ? "middle" : "senior",
    priority: index % 3 === 0 ? "important" : "core",
  }),
) satisfies components["schemas"]["QuestionSummary"][];

export const errorFixtures = {
  404: {
    error: { code: "NOT_FOUND", message: "MOCK_ONLY_F02 question not found." },
    requestId: "mock-request-404",
  },
  422: {
    error: {
      code: "VALIDATION_ERROR",
      message: "MOCK_ONLY_F02 invalid query.",
      details: { field: "limit", reason: "Must be at most 100." },
    },
    requestId: "mock-request-422",
  },
  500: {
    error: { code: "INTERNAL_ERROR", message: "MOCK_ONLY_F02 server error." },
    requestId: "mock-request-500",
  },
} satisfies {
  [
    Status in 404 | 422 | 500
  ]: paths["/api/v1/questions/{id}"]["get"]["responses"][Status]["content"]["application/json"];
};

// MOCK_ONLY_F05: synthetic renderer payload, never production learning content.
export const questionDetailFixture = {
  ...questionFixture,
  answer: {
    quick: "MOCK_ONLY_F05 quick. **Recall placeholder.**",
    standard: [
      "# MOCK_ONLY_F05 standard",
      "| Example | Value |\n| --- | --- |\n| Test | Placeholder |",
      '```javascript\nconst example = "MOCK_ONLY_F05 " + "a deliberately long line to test code scrolling without widening the mobile viewport";\nconsole.log(example);\n```',
      "[Safe reference](https://example.com/reference)",
      "[Unsafe reference](javascript:alert%281%29)",
      "<script>globalThis.markdownExecuted = true</script>",
      '<iframe src="https://example.com/embed"></iframe>',
      "![Disabled remote image](https://example.com/tracker.png)",
    ].join("\n\n"),
    deepDive: "MOCK_ONLY_F05 deep.\n\n- Synthetic detail\n- Not study material",
  },
  sourceLinks: [
    { title: "MOCK_ONLY_F05 source", url: "https://example.com/reference" },
    { title: "Unsafe source", url: "javascript:alert(1)" },
  ],
} satisfies components["schemas"]["QuestionDetail"];
