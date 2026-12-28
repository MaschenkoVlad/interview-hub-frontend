"use client";

import type { ReviewRating } from "@/entities/review/api";
import { GradeConfirmation } from "@/entities/review/grade-confirmation";
import { ApiError } from "@/shared/api/errors";
import { Button } from "@/shared/ui/button";
import { InlineError } from "@/shared/ui/inline-error";

import type { useReviewQuestion } from "./use-review-question";

const ratings: { value: ReviewRating; label: string }[] = [
  { value: "again", label: "Again — не вспомнил" },
  { value: "hard", label: "Hard — с трудом" },
  { value: "good", label: "Good — вспомнил" },
  { value: "easy", label: "Easy — легко" },
];

export function ReviewQuestion({
  review,
}: {
  review: ReturnType<typeof useReviewQuestion>;
}) {
  if (review.isSuccess) return <GradeConfirmation result={review.data} />;
  const conflict =
    review.error instanceof ApiError && review.error.status === 409;
  return (
    <section aria-label="Самооценка воспоминания" className="space-y-4">
      <h2 className="text-xl font-semibold">
        Насколько легко удалось вспомнить?
      </h2>
      <p className="text-muted-foreground">
        Это ваша оценка воспоминания, а не проверка правильности ответа.
      </p>
      <div className="flex flex-wrap gap-2">
        {ratings.map(({ value, label }) => (
          <Button
            key={value}
            variant="outline"
            disabled={review.isPending || review.selectedRating !== null}
            aria-pressed={review.selectedRating === value}
            onClick={() => void review.submit(value)}
          >
            {label}
          </Button>
        ))}
      </div>
      {review.selectedRating && <p>Выбрано: {review.selectedRating}.</p>}
      {review.isPending && <p role="status">Сохраняем оценку…</p>}
      {review.isError && (
        <InlineError
          message={
            conflict
              ? "Конфликт при сохранении (409). Оценка не подтверждена. Повторите исходный запрос. Если конфликт остаётся, требуется проверка на стороне сервиса; новая оценка пока недоступна."
              : "Сохранение оценки не подтверждено. Вопрос и выбранная оценка сохранены на экране. Повторите исходный запрос."
          }
          onRetry={() => void review.submit()}
          retrying={review.isPending}
        />
      )}
    </section>
  );
}
