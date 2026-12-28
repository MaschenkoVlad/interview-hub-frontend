"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";

import { getStatisticsOverview } from "@/entities/statistics/api";
import { StatisticsSummary } from "@/entities/statistics/statistics-summary";
import { createBrowserApiClient } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { Button } from "@/shared/ui/button";
import { InlineError } from "@/shared/ui/inline-error";

/** Both screens observe the cache invalidated by confirmed grading. Failed
 * refreshes hide stale metrics instead of presenting them as current history.
 */
export function StatisticsOverview({
  view,
}: {
  view: "dashboard" | "statistics";
}) {
  const overview = useQuery({
    queryKey: queryKeys.statistics,
    queryFn: ({ signal }) =>
      getStatisticsOverview(createBrowserApiClient(), signal),
    retry: false,
    networkMode: "always",
  });
  const dashboard = view === "dashboard";
  return (
    <div className="min-w-0 space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">
        {dashboard ? "Обзор" : "Статистика"}
      </h1>
      {overview.isPending && <p role="status">Загружаем статистику…</p>}
      {overview.isError && (
        <InlineError
          message="Не удалось загрузить актуальную статистику. Попробуйте ещё раз."
          onRetry={() => void overview.refetch()}
          retrying={overview.isFetching}
        />
      )}
      {overview.data && !overview.isError && (
        <>
          {overview.isFetching && (
            <p role="status">
              Обновляем статистику. Пока показаны предыдущие данные.
            </p>
          )}
          {dashboard &&
            (overview.data.dueCount > 0 ? (
              <Button asChild>
                <Link href="/review">Продолжить повторение</Link>
              </Button>
            ) : (
              <p>
                На сегодня повторений нет. Можно выбрать новые вопросы в
                каталоге.
              </p>
            ))}
          <StatisticsSummary data={overview.data} detailed={!dashboard} />
        </>
      )}
      <div className="flex flex-wrap gap-3">
        <Button asChild variant="outline">
          <Link href="/tracks">Открыть каталог</Link>
        </Button>
        {dashboard && (
          <Button asChild variant="outline">
            <Link href="/statistics">Посмотреть статистику</Link>
          </Button>
        )}
      </div>
    </div>
  );
}
