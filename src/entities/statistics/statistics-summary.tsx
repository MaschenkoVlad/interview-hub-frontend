import Link from "next/link";

import { formatProfileTime } from "@/shared/lib/profile-time";

import type { StatisticsOverview } from "./api";

const percent = (value: number | null) =>
  value === null
    ? "Нет доступных вопросов"
    : `${String(value).replace(".", ",")}%`;

/** Present API aggregates verbatim; no local scoring or weak-topic thresholds. */
export function StatisticsSummary({
  data,
  detailed,
}: {
  data: StatisticsOverview;
  detailed: boolean;
}) {
  const { reportingInterval, profileTimezone } = data;
  return (
    <div className="min-w-0 space-y-6">
      <section
        aria-label="Период отчёта"
        className="space-y-2 text-sm text-muted-foreground"
      >
        <p>
          Период оценок: с{" "}
          <time dateTime={reportingInterval.start}>
            {formatProfileTime(reportingInterval.start, profileTimezone)}
          </time>
          {" до "}
          <time dateTime={reportingInterval.end}>
            {formatProfileTime(reportingInterval.end, profileTimezone)}
          </time>{" "}
          (конец не включён).
        </p>
        <p>
          Часовой пояс профиля:{" "}
          <span className="break-words">{profileTimezone}</span>.
        </p>
      </section>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-card p-4">
          <dt>К повторению сейчас</dt>
          <dd className="mt-2 text-2xl font-semibold">{data.dueCount}</dd>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <dt>Попытки за период</dt>
          <dd className="mt-2 text-2xl font-semibold">{data.attempts}</dd>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <dt>Повторённые вопросы за всё время</dt>
          <dd className="mt-2 text-2xl font-semibold">
            {data.reviewedQuestions} из {data.totalQuestions}
          </dd>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <dt>Покрытие каталога</dt>
          <dd className="mt-2 text-2xl font-semibold">
            {percent(data.coveragePercent)}
          </dd>
        </div>
      </dl>
      {data.reviewedQuestions === 0 && (
        <section aria-label="Начало подготовки" className="space-y-2">
          <h2 className="text-xl font-semibold">
            Пока нет повторённых вопросов
          </h2>
          <p>
            Выберите вопрос в каталоге, попробуйте вспомнить ответ и оцените
            своё воспроизведение после раскрытия.
          </p>
        </section>
      )}
      {data.attempts === 0 && (
        <p>
          За этот период оценок нет. Это не означает плохое воспроизведение.
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        Покрытие — доля доступных вопросов, повторённых хотя бы раз за всё
        время. Попытки — сохранённые самооценки воспроизведения за указанный
        период. Просмотр ответа не считается повторением. Покрытие и самооценки
        не измеряют готовность к собеседованию.
      </p>
      {detailed && (
        <section aria-labelledby="rating-distribution" className="space-y-3">
          <h2 id="rating-distribution" className="text-xl font-semibold">
            Самооценки воспроизведения
          </h2>
          <p>
            Количество оценок в выборке: {data.attempts}. Даже несколько оценок
            не доказывают владение темой.
          </p>
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt>Again — не удалось вспомнить</dt>
              <dd>{data.ratingDistribution.again}</dd>
            </div>
            <div>
              <dt>Hard — вспомнил с трудом</dt>
              <dd>{data.ratingDistribution.hard}</dd>
            </div>
            <div>
              <dt>Good — вспомнил</dt>
              <dd>{data.ratingDistribution.good}</dd>
            </div>
            <div>
              <dt>Easy — вспомнил легко</dt>
              <dd>{data.ratingDistribution.easy}</dd>
            </div>
          </dl>
        </section>
      )}
      <section aria-labelledby="topic-coverage" className="space-y-3">
        <h2 id="topic-coverage" className="text-xl font-semibold">
          Покрытие по темам
        </h2>
        {data.topics.length === 0 ? (
          <p>Тем для отображения пока нет.</p>
        ) : (
          <ul className="space-y-3">
            {data.topics.map((topic) => (
              <li
                key={topic.topicId}
                className="space-y-2 rounded-xl border bg-card p-4"
              >
                <Link
                  className="inline-flex min-h-11 items-center break-words text-primary underline underline-offset-4"
                  href={`/topics/${encodeURIComponent(topic.slug)}`}
                >
                  {topic.title}
                </Link>
                <p>
                  Повторено: {topic.reviewedQuestions} из {topic.totalQuestions}
                  . Покрытие: {percent(topic.coveragePercent)}.
                </p>
                {topic.totalQuestions > 0 && topic.reviewedQuestions === 0 && (
                  <p>Ещё не изучено: сохранённых повторений нет.</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section
        aria-label="Как читать показатели"
        className="space-y-2 text-sm text-muted-foreground"
      >
        <p>
          «Не изучено» означает отсутствие сохранённых повторений; прочитанные
          без оценки ответы сюда не входят.
        </p>
        <p>
          «Не оценено» означает отсутствие проверки правильности ответа:
          объективная проверка знаний здесь не проводится.
        </p>
        <p>
          «Плохое воспроизведение» описывает самооценки Again и Hard, а не
          неизученные темы. Рейтинг слабых тем по этим данным не строится.
        </p>
      </section>
    </div>
  );
}
