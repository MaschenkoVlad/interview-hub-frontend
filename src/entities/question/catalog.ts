import type { Client } from "openapi-fetch";

import type {
  components,
  operations,
  paths,
} from "@/shared/api/generated/openapi";

export type QuestionSummary = components["schemas"]["QuestionSummary"];
export type QuestionPage = components["schemas"]["QuestionPage"];
export type QuestionQuery = NonNullable<
  operations["listQuestions"]["parameters"]["query"]
>;

export const difficultyLabels = {
  junior: "Junior",
  middle: "Middle",
  senior: "Senior",
} satisfies Record<components["schemas"]["Difficulty"], string>;

export const priorityLabels = {
  core: "Основной",
  important: "Важный",
  advanced: "Углублённый",
  optional: "Дополнительный",
} satisfies Record<components["schemas"]["Priority"], string>;

/** Preserve backend ordering and pagination; do not sort or deduplicate locally. */
export async function getQuestions(api: Client<paths>, query: QuestionQuery) {
  const { data } = await api.GET("/api/v1/questions", {
    params: { query },
  });
  if (!data) throw new Error("Missing questions response");
  return data;
}
