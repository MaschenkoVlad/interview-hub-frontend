"use client";

import { useQuery } from "@tanstack/react-query";

import { getQuestion } from "@/entities/question/detail";
import { QuestionMetadata } from "@/entities/question/question-metadata";
import type { GradeReviewResult } from "@/entities/review/api";
import { createBrowserApiClient } from "@/shared/api/client";
import { ApiError } from "@/shared/api/errors";
import { queryKeys } from "@/shared/api/query-keys";
import { ContentLink } from "@/shared/ui/content-link";
import { InlineError } from "@/shared/ui/inline-error";
import { MarkdownRenderer } from "@/shared/ui/markdown-renderer";
import { QuestionStudy } from "@/widgets/question/question-study";

export function ReviewCard({
  questionId,
  onGraded,
  onPendingChange,
}: {
  questionId: string;
  onGraded: (result: GradeReviewResult) => void;
  onPendingChange: (pending: boolean) => void;
}) {
  const query = useQuery({
    queryKey: queryKeys.question(questionId),
    queryFn: ({ signal }) =>
      getQuestion(createBrowserApiClient(), questionId, signal),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const question = query.data;
  return (
    <article className="min-w-0 space-y-6">
      {query.isPending && <p role="status">Загружаем вопрос…</p>}
      {query.isError && (
        <InlineError
          message={
            query.error instanceof ApiError && query.error.status === 404
              ? "Вопрос больше недоступен. Оценка не отправлена. Повторите загрузку или завершите сессию."
              : "Не удалось загрузить вопрос. Попробуйте ещё раз."
          }
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      )}
      {question && (
        <>
          <h2 className="text-2xl font-semibold break-words">
            {question.title}
          </h2>
          <QuestionMetadata question={question} />
          <QuestionStudy
            key={questionId}
            questionId={questionId}
            onGraded={onGraded}
            onPendingChange={onPendingChange}
            quick={
              question.answer.quick.trim() ? (
                <MarkdownRenderer>{question.answer.quick}</MarkdownRenderer>
              ) : (
                <p>Краткий ответ пока не добавлен. Выберите Standard.</p>
              )
            }
            standard={
              question.answer.standard.trim() ? (
                <MarkdownRenderer>{question.answer.standard}</MarkdownRenderer>
              ) : (
                <p>Подробный ответ пока не добавлен. Выберите Quick.</p>
              )
            }
            deepDive={
              question.answer.deepDive?.trim() ? (
                <MarkdownRenderer>{question.answer.deepDive}</MarkdownRenderer>
              ) : undefined
            }
          />
          {question.sourceLinks.length > 0 && (
            <section aria-label="Источники" className="space-y-3">
              <h2 className="text-xl font-semibold">Источники</h2>
              <ul className="list-disc space-y-2 pl-5">
                {question.sourceLinks.map((source, index) => (
                  <li key={index}>
                    <ContentLink href={source.url}>
                      {source.title || source.url}
                    </ContentLink>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </article>
  );
}
