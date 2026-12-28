import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import DashboardPage from "@/app/dashboard/page";
import StatisticsPage from "@/app/statistics/page";
import { queryKeys } from "@/shared/api/query-keys";
import { formatProfileTime } from "@/shared/lib/profile-time";
import {
  confirmedGradeFixture,
  dueReviewsFixture,
  reviewConflictFixture,
} from "@/tests/fixtures/review";
import {
  afterGradeStatisticsFixture,
  emptyStatisticsFixture,
  statisticsFixture,
} from "@/tests/fixtures/statistics";
import { renderWithQuery } from "@/tests/render-with-query";
import { QuestionStudy } from "@/widgets/question/question-study";

const fetchMock = vi.fn<typeof fetch>();
function metric(label: string) {
  const parent = screen.getByText(label, { selector: "dt" }).parentElement;
  if (!parent) throw new Error("Missing metric container");
  return within(parent).getByRole("definition");
}
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://statistics.invalid");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock
    .mockReset()
    .mockImplementation(async () => Response.json(statisticsFixture));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test.each([DashboardPage, StatisticsPage])(
  "new profile shows API zeros, without fictional ratings or poor-recall classification",
  async (Page) => {
    fetchMock.mockResolvedValueOnce(Response.json(emptyStatisticsFixture));
    renderWithQuery(<Page />);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Загружаем статистику",
    );
    expect(screen.queryByText("К повторению сейчас")).not.toBeInTheDocument();
    await screen.findByRole("heading", {
      name: "Пока нет повторённых вопросов",
    });
    expect(metric("К повторению сейчас")).toHaveTextContent(/^0$/);
    expect(metric("Попытки за период")).toHaveTextContent(/^0$/);
    expect(metric("Покрытие каталога")).toHaveTextContent(/^0%$/);
    expect(metric("Повторённые вопросы за всё время")).toHaveTextContent(
      "0 из 23",
    );
    expect(screen.getByText(/За этот период оценок нет/)).toBeInTheDocument();
    expect(screen.getByText(/Ещё не изучено/)).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Продолжить повторение" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  },
);

test("dashboard displays API coverage without recomputing its precision and links to due/topic", async () => {
  renderWithQuery(<DashboardPage />);
  expect(
    await screen.findByRole("link", { name: "Продолжить повторение" }),
  ).toHaveAttribute("href", "/review");
  expect(metric("К повторению сейчас")).toHaveTextContent(/^2$/);
  expect(metric("Покрытие каталога")).toHaveTextContent("17,4%");
  expect(
    screen.getByRole("link", { name: statisticsFixture.topics[0].title }),
  ).toHaveAttribute("href", `/topics/${statisticsFixture.topics[0].slug}`);
  const input = fetchMock.mock.calls[0][0];
  expect(input).toBeInstanceOf(Request);
  if (input instanceof Request) {
    expect(input.url).toBe(
      "http://statistics.invalid/api/v1/statistics/overview",
    );
    expect(input.cache).toBe("no-store");
    expect(input.signal).toBeInstanceOf(AbortSignal);
  }
});

test("statistics shows the supplied distribution, sample, interval and profile zone", async () => {
  renderWithQuery(<StatisticsPage />);
  await screen.findByRole("heading", { name: "Самооценки воспроизведения" });
  for (const [label, count] of [
    ["Again — не удалось вспомнить", 1],
    ["Hard — вспомнил с трудом", 2],
    ["Good — вспомнил", 3],
    ["Easy — вспомнил легко", 1],
  ] as const) {
    expect(metric(label)).toHaveTextContent(String(count));
  }
  expect(
    screen.getByText(
      "Количество оценок в выборке: 7. Даже несколько оценок не доказывают владение темой.",
    ),
  ).toBeInTheDocument();
  const period = screen.getByRole("region", { name: "Период отчёта" });
  expect(period).toHaveTextContent("Europe/Kyiv");
  expect(period.querySelector("time")).toHaveAttribute(
    "datetime",
    statisticsFixture.reportingInterval.start,
  );
  expect(period.querySelector("time")).toHaveTextContent(
    "2 дек. 2026 г., 00:00",
  );
});

test("coverage preserves API precision without local rounding", async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({ ...statisticsFixture, coveragePercent: 17.39130435 }),
  );
  renderWithQuery(<StatisticsPage />);
  await screen.findByText("Покрытие каталога");
  expect(metric("Покрытие каталога")).toHaveTextContent("17,39130435%");
});

test("an empty reporting period does not reset lifetime coverage or label studied topics as unstudied", async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({
      ...statisticsFixture,
      attempts: 0,
      ratingDistribution: emptyStatisticsFixture.ratingDistribution,
    }),
  );
  renderWithQuery(<StatisticsPage />);
  await screen.findByText(/За этот период оценок нет/);
  expect(metric("Повторённые вопросы за всё время")).toHaveTextContent(
    "4 из 23",
  );
  expect(screen.queryByText(/Ещё не изучено/)).not.toBeInTheDocument();
  expect(
    screen.queryByRole("heading", { name: "Пока нет повторённых вопросов" }),
  ).not.toBeInTheDocument();
});

test("an empty catalog displays unavailable coverage without fabricating a denominator", async () => {
  fetchMock.mockResolvedValueOnce(
    Response.json({
      ...emptyStatisticsFixture,
      totalQuestions: 0,
      coveragePercent: null,
      topics: [],
    }),
  );
  renderWithQuery(<StatisticsPage />);
  await screen.findByText("Тем для отображения пока нет.");
  expect(metric("Покрытие каталога")).toHaveTextContent(
    "Нет доступных вопросов",
  );
});

test.each([
  "network",
  500,
  404,
  "malformed",
  "timezone",
  "missing",
  "negative",
  "unzoned",
])(
  "%s failure stays an error, offers retry, and never substitutes zeros",
  async (failure) => {
    if (failure === "network")
      fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    else if (typeof failure === "number")
      fetchMock.mockResolvedValueOnce(
        Response.json(reviewConflictFixture, { status: failure }),
      );
    else if (failure === "malformed")
      fetchMock.mockResolvedValueOnce(new Response("{broken"));
    else
      fetchMock.mockResolvedValueOnce(
        Response.json({
          ...statisticsFixture,
          ...(failure === "timezone"
            ? { profileTimezone: "Invalid/Zone" }
            : {}),
          ...(failure === "missing" ? { attempts: undefined } : {}),
          ...(failure === "negative" ? { dueCount: -1 } : {}),
          ...(failure === "unzoned"
            ? {
                reportingInterval: {
                  ...statisticsFixture.reportingInterval,
                  start: "2026-12-01T22:00:00",
                },
              }
            : {}),
        }),
      );
    renderWithQuery(<StatisticsPage />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Не удалось загрузить актуальную статистику",
    );
    expect(screen.queryByText("К повторению сейчас")).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent("Private conflict diagnostic");
    fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" }));
    await screen.findByRole("heading", { name: "Самооценки воспроизведения" });
    expect(metric("Попытки за период")).toHaveTextContent(/^7$/);
  },
);

test("failed background refresh hides stale values and retry restores current metrics", async () => {
  const { client } = renderWithQuery(<StatisticsPage />);
  await screen.findByText("К повторению сейчас");
  fetchMock.mockRejectedValueOnce(new TypeError("offline"));
  await act(async () => {
    await client.invalidateQueries({ queryKey: queryKeys.statistics });
  });
  await screen.findByRole("alert");
  expect(screen.queryByText("К повторению сейчас")).not.toBeInTheDocument();
  fetchMock.mockResolvedValueOnce(Response.json(afterGradeStatisticsFixture));
  fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" }));
  await screen.findByText("К повторению сейчас");
  expect(metric("Попытки за период")).toHaveTextContent(/^8$/);
});

test("only a confirmed grade invalidates/refetches mounted statistics; failed grade retains metrics", async () => {
  let graded = false;
  let posts = 0;
  fetchMock.mockImplementation(async (input) => {
    if (!(input instanceof Request)) throw new Error("Expected request");
    if (input.method === "POST") {
      if (++posts === 1) throw new TypeError("offline");
      graded = true;
      return Response.json(confirmedGradeFixture(await input.json()));
    }
    return Response.json(
      graded ? afterGradeStatisticsFixture : statisticsFixture,
    );
  });
  renderWithQuery(
    <>
      <StatisticsPage />
      <QuestionStudy
        questionId={dueReviewsFixture.items[0].question.id}
        quick={<p>MOCK ONLY answer</p>}
        standard={<p>MOCK ONLY standard</p>}
      />
    </>,
  );
  await screen.findByText("К повторению сейчас");
  fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
  expect(metric("Попытки за период")).toHaveTextContent(/^7$/);
  fireEvent.click(screen.getByRole("button", { name: /Good/ }));
  await screen.findByRole("alert");
  expect(metric("Попытки за период")).toHaveTextContent(/^7$/);
  fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" }));
  await screen.findByText(/Оценка сохранена/);
  await waitFor(() =>
    expect(metric("Попытки за период")).toHaveTextContent(/^8$/),
  );
  expect(metric("К повторению сейчас")).toHaveTextContent(/^1$/);
  expect(metric("Good — вспомнил")).toHaveTextContent(/^4$/);
});

test.each([
  ["2026-12-18T23:30:00Z", "Europe/Kyiv", "19 дек. 2026 г., 01:30"],
  ["2026-03-29T00:30:00Z", "Europe/Kyiv", "29 мар. 2026 г., 02:30"],
  ["2026-03-29T01:30:00Z", "Europe/Kyiv", "29 мар. 2026 г., 04:30"],
  ["2026-12-18T00:30:00Z", "America/New_York", "17 дек. 2026 г., 19:30"],
])(
  "formats %s in profile %s including date/DST transitions",
  (instant, zone, expected) => {
    expect(formatProfileTime(instant, zone)).toBe(expected);
  },
);
