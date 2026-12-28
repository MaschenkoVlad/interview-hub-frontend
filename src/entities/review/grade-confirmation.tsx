"use client";

import { useEffect, useRef } from "react";

import type { GradeReviewResult } from "./api";

export function GradeConfirmation({ result }: { result: GradeReviewResult }) {
  const confirmation = useRef<HTMLDivElement>(null);
  useEffect(() => {
    confirmation.current?.focus();
  }, []);
  return (
    <div
      ref={confirmation}
      tabIndex={-1}
      role="status"
      className="space-y-2 rounded-xl border bg-card p-4"
    >
      <p>Оценка сохранена: {result.rating}.</p>
      <p>
        Следующее повторение:{" "}
        <time dateTime={result.nextDueAt}>
          {new Date(result.nextDueAt).toLocaleString("ru-RU", {
            timeZoneName: "short",
          })}
        </time>{" "}
        (часовой пояс браузера).
      </p>
    </div>
  );
}
