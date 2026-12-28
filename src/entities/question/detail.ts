import type { Client } from "openapi-fetch";

import type { components, paths } from "@/shared/api/generated/openapi";

export type QuestionDetail = components["schemas"]["QuestionDetail"];

export async function getQuestion(
  api: Client<paths>,
  questionId: string,
  signal?: AbortSignal,
) {
  const { data } = await api.GET("/api/v1/questions/{id}", {
    params: { path: { id: questionId } },
    signal,
  });
  if (!data) throw new Error("Missing question response");
  return data;
}
