import Link from "next/link";
import { notFound } from "next/navigation";

import { getQuestion } from "@/entities/question/detail";
import { QuestionMetadata } from "@/entities/question/question-metadata";
import { ApiError } from "@/shared/api/errors";
import { createServerApiClient } from "@/shared/api/server-client";
import { ContentLink } from "@/shared/ui/content-link";
import { MarkdownRenderer } from "@/shared/ui/markdown-renderer";
import { RetryRequest } from "@/shared/ui/retry-request";
import { QuestionStudy } from "./question-study";

/** Server read/composition; study controls hydrate, grading uses the browser API. */
export async function QuestionReader({ questionId }: { questionId: string }) {
  let question;
  try {
    question = await getQuestion(createServerApiClient(), questionId);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) notFound();
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-semibold tracking-tight">Вопрос</h1>
        <RetryRequest message="Не удалось загрузить вопрос. Попробуйте ещё раз." />
        <Link
          href="/tracks"
          className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
        >
          Вернуться в каталог
        </Link>
      </div>
    );
  }

  return (
    <article className="min-w-0 space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight break-words">
        {question.title}
      </h1>
      <QuestionMetadata question={question} />
      <QuestionStudy
        key={`${question.id}:${question.contentRevision}`}
        questionId={question.id}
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
      <Link
        href="/tracks"
        className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
      >
        Вернуться в каталог
      </Link>
    </article>
  );
}
