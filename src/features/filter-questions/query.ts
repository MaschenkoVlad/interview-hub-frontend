import {
  difficultyLabels,
  priorityLabels,
  type QuestionQuery,
} from "@/entities/question/catalog";

export type SearchParams = Record<string, string | string[] | undefined>;
export type QuestionFilters = Pick<QuestionQuery, "priority" | "difficulty"> & {
  offset: number;
  limit: number;
};

export function singleParam(value: SearchParams[string]) {
  return typeof value === "string" ? value : undefined;
}

function enumValue<T extends string>(
  value: SearchParams[string],
  values: Record<T, string>,
) {
  return Object.keys(values).find((key): key is T => key === value);
}

function integer(value: SearchParams[string], fallback: number) {
  const raw = singleParam(value);
  if (!raw || !/^\d+$/.test(raw)) return fallback;
  const parsed = Number(raw);
  return Number.isSafeInteger(parsed) ? parsed : fallback;
}

/** URL input is untrusted. Bounds/defaults follow the pinned catalog contract.
 * Topic selection lives in /topics/[slug]; its API id is resolved by the server.
 * See docs/api-contract.md for provisional filter and ordering assumptions.
 */
export function readQuestionFilters(params: SearchParams): QuestionFilters {
  return {
    priority: enumValue(params.priority, priorityLabels),
    difficulty: enumValue(params.difficulty, difficultyLabels),
    offset: Math.min(integer(params.offset, 0), Number.MAX_SAFE_INTEGER - 100),
    limit: Math.max(1, Math.min(100, integer(params.limit, 20))),
  };
}

export function questionListHref(pathname: string, filters: QuestionFilters) {
  const params = new URLSearchParams();
  if (filters.priority) params.set("priority", filters.priority);
  if (filters.difficulty) params.set("difficulty", filters.difficulty);
  if (filters.limit !== 20) params.set("limit", String(filters.limit));
  if (filters.offset > 0) params.set("offset", String(filters.offset));
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}
