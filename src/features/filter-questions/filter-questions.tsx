"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { difficultyLabels, priorityLabels } from "@/entities/question/catalog";
import { Button } from "@/shared/ui/button";

import {
  questionListHref,
  readQuestionFilters,
  type QuestionFilters,
} from "./query";

/** The URL owns applied filters; the form keeps drafts until explicit submission. */
export function FilterQuestions({
  pathname,
  filters,
}: {
  pathname: string;
  filters: QuestionFilters;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const inputClass =
    "min-h-11 w-full rounded-md border border-input bg-card px-3 text-base";

  return (
    <form
      aria-label="Фильтры вопросов"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const next = readQuestionFilters({
          priority: String(form.get("priority") ?? ""),
          difficulty: String(form.get("difficulty") ?? ""),
          limit: String(form.get("limit") ?? ""),
        });
        startTransition(() => router.push(questionListHref(pathname, next)));
      }}
      className="space-y-4 rounded-xl border bg-card p-4"
    >
      <fieldset disabled={pending} className="space-y-4">
        <legend className="mb-3 font-semibold">Фильтры вопросов</legend>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-2 text-sm">
            <span className="block">Приоритет</span>
            <select
              name="priority"
              defaultValue={filters.priority ?? ""}
              className={inputClass}
            >
              <option value="">Любой</option>
              {Object.entries(priorityLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm">
            <span className="block">Сложность</span>
            <select
              name="difficulty"
              defaultValue={filters.difficulty ?? ""}
              className={inputClass}
            >
              <option value="">Любая</option>
              {Object.entries(difficultyLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm">
            <span className="block">На странице</span>
            <input
              name="limit"
              type="number"
              min={1}
              max={100}
              step={1}
              required
              defaultValue={filters.limit}
              className={inputClass}
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button type="submit">{pending ? "Загрузка…" : "Применить"}</Button>
          <Button
            type="button"
            variant="outline"
            onClick={(event) => {
              // Reset unsaved drafts even when the URL is already unfiltered.
              event.currentTarget.form?.reset();
              startTransition(() => router.push(pathname));
            }}
          >
            Сбросить фильтры
          </Button>
        </div>
      </fieldset>
      {pending && (
        <p role="status" className="text-sm text-muted-foreground">
          Загрузка вопросов…
        </p>
      )}
    </form>
  );
}
