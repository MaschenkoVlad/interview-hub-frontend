import Link from "next/link";

import type { QuestionPage } from "@/entities/question/catalog";
import { QuestionCard } from "@/entities/question/question-card";
import {
  questionListHref,
  type QuestionFilters,
} from "@/features/filter-questions/query";
import { Button } from "@/shared/ui/button";

export function QuestionList({
  page,
  pathname,
  filters,
}: {
  page: QuestionPage;
  pathname: string;
  filters: QuestionFilters;
}) {
  const href = (offset: number) =>
    questionListHref(pathname, { ...filters, offset, limit: page.limit });
  const nextOffset = page.offset + page.limit;
  return (
    <section aria-label="Вопросы" className="space-y-6">
      {page.items.length ? (
        <>
          <p role="status" className="text-sm text-muted-foreground">
            Вопросы {page.offset + 1}–{page.offset + page.items.length} из{" "}
            {page.total}
          </p>
          <ul className="space-y-4">
            {page.items.map((question) => (
              <li key={question.id}>
                <QuestionCard question={question} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="space-y-3 rounded-xl border bg-card p-6">
          <p role="status">
            {page.total === 0
              ? "Вопросы не найдены. В этой теме пока нет вопросов с выбранными фильтрами."
              : "На этой странице нет вопросов."}
          </p>
          {page.offset > 0 && (
            <Link
              href={href(0)}
              className="inline-flex min-h-11 items-center rounded-sm text-primary underline underline-offset-4"
            >
              К первой странице
            </Link>
          )}
        </div>
      )}
      <nav aria-label="Страницы вопросов" className="flex flex-wrap gap-3">
        {page.offset > 0 ? (
          <Button asChild variant="outline">
            <Link
              href={href(Math.max(0, page.offset - page.limit))}
              prefetch={false}
            >
              Предыдущая
            </Link>
          </Button>
        ) : (
          <Button variant="outline" disabled>
            Предыдущая
          </Button>
        )}
        {nextOffset < page.total ? (
          <Button asChild variant="outline">
            <Link href={href(nextOffset)} prefetch={false}>
              Следующая
            </Link>
          </Button>
        ) : (
          <Button variant="outline" disabled>
            Следующая
          </Button>
        )}
      </nav>
    </section>
  );
}
