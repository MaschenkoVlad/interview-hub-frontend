import Link from "next/link";
import { notFound } from "next/navigation";

import { getQuestions } from "@/entities/question/catalog";
import { getTopic } from "@/entities/topic/catalog";
import { FilterQuestions } from "@/features/filter-questions/filter-questions";
import {
  questionListHref,
  readQuestionFilters,
  type SearchParams,
} from "@/features/filter-questions/query";
import { ApiError } from "@/shared/api/errors";
import { createServerApiClient } from "@/shared/api/server-client";
import { RetryRequest } from "@/shared/ui/retry-request";

import { QuestionList } from "./question-list";

/** Slug resolves the authoritative topicId before fetching its question page.
 * Expected read failures stay inline so filters and navigation remain available.
 */
export async function TopicCatalog({
  slug,
  searchParams,
}: {
  slug: string;
  searchParams: SearchParams;
}) {
  let api;
  let topic;
  try {
    api = createServerApiClient();
    topic = await getTopic(api, slug);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-semibold tracking-tight">Тема</h1>
        <RetryRequest message="Не удалось загрузить тему. Попробуйте ещё раз." />
        <Link
          href="/tracks"
          className="inline-flex min-h-11 items-center rounded-sm text-primary underline underline-offset-4"
        >
          Вернуться в каталог
        </Link>
      </div>
    );
  }

  const filters = readQuestionFilters(searchParams);
  const pathname = `/topics/${encodeURIComponent(topic.slug)}`;
  let page;
  try {
    page = await getQuestions(api, { ...filters, topicId: topic.id });
  } catch {
    // Render the same filter form on failure; retry never changes its URL state.
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight break-words">
        {topic.title}
      </h1>
      <Link
        href="/tracks"
        className="inline-flex min-h-11 items-center rounded-sm text-primary underline underline-offset-4"
      >
        Выбрать другую тему
      </Link>
      <FilterQuestions
        key={questionListHref(pathname, filters)}
        pathname={pathname}
        filters={filters}
      />
      {page ? (
        <QuestionList page={page} pathname={pathname} filters={filters} />
      ) : (
        <RetryRequest message="Не удалось загрузить вопросы. Фильтры сохранены; попробуйте ещё раз." />
      )}
    </div>
  );
}
