"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  getDueReviews,
  type DueReviewQueue,
  type GradeReviewResult,
} from "@/entities/review/api";
import { GradeConfirmation } from "@/entities/review/grade-confirmation";
import { createBrowserApiClient } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { Button } from "@/shared/ui/button";
import { InlineError } from "@/shared/ui/inline-error";

import { ReviewCard } from "./review-card";

/** A session snapshots API order on Start. Refetches cannot replace an active card
 * or erase an unresolved rating. Only confirmed responses advance progress.
 */
export function ReviewSession() {
  const due = useQuery({
    queryKey: queryKeys.due,
    queryFn: ({ signal }) => getDueReviews(createBrowserApiClient(), signal),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const [session, setSession] = useState<DueReviewQueue | null>(null);
  const [results, setResults] = useState<GradeReviewResult[]>([]);
  const [index, setIndex] = useState(0);
  const [finished, setFinished] = useState(false);
  const [pending, setPending] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const current = session?.items[index];
  const result = results[index];

  useEffect(() => {
    if (session) heading.current?.focus();
  }, [session, index, finished]);

  const catalogLink = (
    <Link
      href="/tracks"
      className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
    >
      Изучить новые вопросы в каталоге
    </Link>
  );
  return (
    <div className="min-w-0 space-y-6">
      <h1
        ref={heading}
        tabIndex={-1}
        className="text-3xl font-semibold tracking-tight"
      >
        Повторение
      </h1>
      {finished ? (
        <section className="space-y-4" aria-label="Итог сессии">
          <h2 className="text-xl font-semibold">Сессия завершена</h2>
          <p>
            Сохранено оценок в этой сессии: {results.length} из{" "}
            {session?.items.length}.
          </p>
          <p className="text-muted-foreground">
            Это количество подтверждённых повторений, а не результат проверки
            знаний.
          </p>
          {catalogLink}
        </section>
      ) : !session ? (
        <>
          {due.isPending && <p role="status">Загружаем очередь повторений…</p>}
          {due.isError && (
            <InlineError
              message="Не удалось загрузить очередь повторений. Попробуйте ещё раз."
              onRetry={() => void due.refetch()}
              retrying={due.isFetching}
            />
          )}
          {due.data &&
            !due.isError &&
            (due.data.items.length === 0 ? (
              <section className="space-y-3">
                <h2 className="text-xl font-semibold">No reviews due today</h2>
                <p>
                  На сегодня повторений нет. Можно выбрать новые вопросы в
                  каталоге.
                </p>
                {catalogLink}
              </section>
            ) : (
              <>
                <p>В очереди: {due.data.items.length}.</p>
                <ol
                  aria-label="Очередь повторений"
                  className="list-decimal space-y-2 pl-6"
                >
                  {due.data.items.map(({ question }) => (
                    <li key={question.id}>{question.title}</li>
                  ))}
                </ol>
                <Button
                  disabled={due.isFetching}
                  onClick={() => {
                    if (due.data) setSession(due.data);
                  }}
                >
                  Начать повторение
                </Button>
              </>
            ))}
        </>
      ) : (
        <>
          <p role="status">
            Сохранено в этой сессии: {results.length} из {session.items.length}.
          </p>
          <progress
            aria-label="Прогресс сессии"
            value={results.length}
            max={session.items.length}
            className="w-full"
          />
          {result ? (
            <>
              <GradeConfirmation result={result} />
              {index + 1 < session.items.length && (
                <Button onClick={() => setIndex(index + 1)}>
                  Следующий вопрос
                </Button>
              )}
            </>
          ) : (
            current && (
              <ReviewCard
                key={current.question.id}
                questionId={current.question.id}
                onPendingChange={setPending}
                onGraded={(saved) =>
                  setResults((previous) => [...previous, saved])
                }
              />
            )
          )}
          <Button
            variant="outline"
            disabled={pending}
            onClick={() => setFinished(true)}
          >
            Завершить сессию
          </Button>
          <details>
            <summary className="min-h-11 cursor-pointer py-2">
              Оставшиеся вопросы
            </summary>
            <ol
              aria-label="Оставшиеся вопросы"
              className="list-decimal space-y-2 pl-6"
            >
              {session.items
                .filter(
                  ({ question }) =>
                    !results.some((saved) => saved.questionId === question.id),
                )
                .map(({ question }) => (
                  <li key={question.id}>{question.title}</li>
                ))}
            </ol>
          </details>
        </>
      )}
    </div>
  );
}
