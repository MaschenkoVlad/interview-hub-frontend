import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { refresh, notFound } = vi.hoisted(() => ({
  refresh: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn() }),
  notFound,
}));

import TopicNotFound from "@/app/topics/[slug]/not-found";
import { QuestionCard } from "@/entities/question/question-card";
import { readQuestionFilters } from "@/features/filter-questions/query";
import { createApiClient } from "@/shared/api/create-client";
import { getQuestions } from "@/entities/question/catalog";
import {
  emptyQuestionPageFixture,
  errorFixtures,
  questionFixture,
  questionPageFixture,
  questionSummaryFixture,
  topicFixture,
  trackFixture,
} from "@/tests/fixtures/catalog";
import { QuestionList } from "@/widgets/catalog/question-list";
import { TopicCatalog } from "@/widgets/catalog/topic-catalog";
import { TrackCatalog } from "@/widgets/catalog/track-catalog";

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubEnv("API_INTERNAL_URL", "http://catalog.invalid");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset();
  refresh.mockClear();
  notFound.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("loads tracks/topics and filters by API topicIds, not guessed slugs", async () => {
  const otherTopic = {
    ...topicFixture,
    id: "unrelated",
    slug: "unrelated",
    title: "MOCK unrelated",
  };
  fetchMock.mockImplementation(async (input) =>
    new URL(
      input instanceof Request ? input.url : String(input),
    ).pathname.endsWith("tracks")
      ? Response.json([trackFixture])
      : Response.json([topicFixture, otherTopic]),
  );
  render(await TrackCatalog({ trackSlug: trackFixture.slug }));
  expect(
    screen.getByRole("link", { name: trackFixture.title }),
  ).toHaveAttribute("aria-current", "page");
  expect(
    screen.getByRole("link", { name: topicFixture.title }),
  ).toHaveAttribute("href", `/topics/${topicFixture.slug}`);
  expect(
    screen.queryByRole("link", { name: otherTopic.title }),
  ).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledTimes(2);
});

test("empty catalog is explicit and does not invent topics or progress", async () => {
  fetchMock.mockImplementation(async () => Response.json([]));
  render(await TrackCatalog({}));
  expect(screen.getByText("Направлений пока нет.")).toBeInTheDocument();
  expect(
    screen.getByText("Тем пока нет для выбранного направления."),
  ).toBeInTheDocument();
  expect(document.body).not.toHaveTextContent(/%|MOCK_ONLY/);
});

test("unknown track retains a way to clear its URL selection", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json([trackFixture]))
    .mockResolvedValueOnce(Response.json([topicFixture]));
  render(await TrackCatalog({ trackSlug: "missing" }));
  expect(screen.getByText(/Направление не найдено/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Все направления" })).toHaveAttribute(
    "href",
    "/tracks",
  );
  expect(
    screen.queryByRole("link", { name: topicFixture.title }),
  ).not.toBeInTheDocument();
});

test("catalog network failure offers in-place retry without leaking diagnostics", async () => {
  fetchMock.mockRejectedValue(new Error("private host diagnostic"));
  render(await TrackCatalog({}));
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Не удалось загрузить каталог",
  );
  expect(document.body).not.toHaveTextContent("private host diagnostic");
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" })),
  );
  expect(refresh).toHaveBeenCalledOnce();
});

test("topic slug resolves to API id; bounded query uses only documented parameters", async () => {
  fetchMock
    .mockResolvedValueOnce(
      Response.json({ ...topicFixture, id: "different-from-slug" }),
    )
    .mockResolvedValueOnce(Response.json(questionPageFixture));
  render(
    await TopicCatalog({
      slug: topicFixture.slug,
      searchParams: {
        priority: "core",
        difficulty: "middle",
        limit: "500",
        offset: "20",
        topicId: "forged",
        track: "ignored",
      },
    }),
  );
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    topicFixture.title,
  );
  const calls = fetchMock.mock.calls.map(([input]) =>
    input instanceof Request ? input : new Request(input),
  );
  expect(calls[0].url).toBe(
    `http://catalog.invalid/api/v1/topics/${topicFixture.slug}`,
  );
  expect(Object.fromEntries(new URL(calls[1].url).searchParams)).toEqual({
    topicId: "different-from-slug",
    priority: "core",
    difficulty: "middle",
    limit: "100",
    offset: "20",
  });
  expect(calls.every((request) => request.cache === "no-store")).toBe(true);
  expect(screen.getByLabelText("Сложность")).toHaveValue("middle");
  expect(
    screen.getByRole("link", { name: questionSummaryFixture.title }),
  ).toHaveAttribute("href", `/questions/${questionSummaryFixture.id}`);
});

test("DTO presentation shows only supplied metadata and never renders answers or history", () => {
  render(
    <QuestionCard
      question={{
        ...questionFixture,
        id: "stable/id ?#",
        title: "<script>unsafe()</script>",
      }}
    />,
  );
  expect(screen.getByText("Middle")).toBeInTheDocument();
  expect(screen.getByText("Основной")).toBeInTheDocument();
  expect(screen.getByText("1 мин.")).toBeInTheDocument();
  expect(screen.getByRole("link")).toHaveAttribute(
    "href",
    "/questions/stable%2Fid%20%3F%23",
  );
  expect(document.querySelector("script")).toBeNull();
  expect(document.body).not.toHaveTextContent(
    /quick placeholder|standard placeholder|Историческая|%/,
  );
});

test("missing runtime metadata is omitted, without inventing defaults", async () => {
  const minimal: Partial<typeof questionSummaryFixture> = {
    ...questionSummaryFixture,
  };
  delete minimal.difficulty;
  delete minimal.priority;
  delete minimal.estimatedMinutes;
  const api = createApiClient("http://catalog.invalid", {
    fetch: async () =>
      Response.json({ ...questionPageFixture, items: [minimal] }),
  });
  const page = await getQuestions(api, {});
  render(<QuestionCard question={page.items[0]} />);
  expect(screen.queryByText("Сложность")).not.toBeInTheDocument();
  expect(screen.queryByText("Приоритет")).not.toBeInTheDocument();
  expect(screen.queryByText("Время на вопрос")).not.toBeInTheDocument();
});

test("only topic-resource 404 invokes notFound and never fetches its questions", async () => {
  fetchMock.mockResolvedValue(
    Response.json(errorFixtures[404], { status: 404 }),
  );
  await expect(
    TopicCatalog({ slug: "missing", searchParams: {} }),
  ).rejects.toThrow("NEXT_NOT_FOUND");
  expect(notFound).toHaveBeenCalledOnce();
  expect(fetchMock).toHaveBeenCalledOnce();
  render(<TopicNotFound />);
  expect(
    screen.getByRole("link", { name: "Вернуться в каталог" }),
  ).toHaveAttribute("href", "/tracks");
});

test.each([404, 422, 500, "network", "invalid-json"])(
  "question failure %s keeps filters, distinguishes errors from empty data and allows retry",
  async (failure) => {
    fetchMock.mockResolvedValueOnce(Response.json(topicFixture));
    if (failure === "network")
      fetchMock.mockRejectedValueOnce(new TypeError("private diagnostic"));
    else if (failure === "invalid-json")
      fetchMock.mockResolvedValueOnce(new Response("private diagnostic"));
    else
      fetchMock.mockResolvedValueOnce(
        Response.json(errorFixtures[500], { status: Number(failure) }),
      );
    render(
      await TopicCatalog({
        slug: topicFixture.slug,
        searchParams: { priority: "core", difficulty: "senior", offset: "20" },
      }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Не удалось загрузить вопросы",
    );
    expect(screen.getByLabelText("Приоритет")).toHaveValue("core");
    expect(screen.getByLabelText("Сложность")).toHaveValue("senior");
    expect(screen.queryByText(/Вопросы не найдены/)).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(
      /private diagnostic|MOCK_ONLY_F02 server error/,
    );
    expect(notFound).not.toHaveBeenCalled();
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Повторить попытку" }),
      ),
    );
    expect(refresh).toHaveBeenCalledOnce();
  },
);

test("topic network failure is recoverable, not a 404", async () => {
  fetchMock.mockRejectedValue(new TypeError("offline"));
  render(await TopicCatalog({ slug: topicFixture.slug, searchParams: {} }));
  expect(screen.getByRole("alert")).toHaveTextContent(
    "Не удалось загрузить тему",
  );
  expect(
    screen.getByRole("link", { name: "Вернуться в каталог" }),
  ).toBeInTheDocument();
  expect(notFound).not.toHaveBeenCalled();
});

test("empty results keep filters and render disabled pagination", async () => {
  fetchMock
    .mockResolvedValueOnce(Response.json(topicFixture))
    .mockResolvedValueOnce(Response.json(emptyQuestionPageFixture));
  render(
    await TopicCatalog({
      slug: topicFixture.slug,
      searchParams: { difficulty: "senior" },
    }),
  );
  expect(screen.getByText(/Вопросы не найдены/)).toBeInTheDocument();
  expect(screen.getByLabelText("Сложность")).toHaveValue("senior");
  expect(screen.getByRole("button", { name: "Предыдущая" })).toBeDisabled();
  expect(screen.getByRole("button", { name: "Следующая" })).toBeDisabled();
});

test("pagination advances by the response window and preserves filters", () => {
  const filters = readQuestionFilters({
    priority: "core",
    difficulty: "middle",
    limit: "20",
  });
  const { rerender } = render(
    <QuestionList
      pathname="/topics/mock-topic"
      filters={filters}
      page={{ ...questionPageFixture, offset: 10, limit: 10, total: 21 }}
    />,
  );
  const nav = screen.getByRole("navigation", { name: "Страницы вопросов" });
  expect(within(nav).getByRole("link", { name: "Предыдущая" })).toHaveAttribute(
    "href",
    "/topics/mock-topic?priority=core&difficulty=middle&limit=10",
  );
  expect(within(nav).getByRole("link", { name: "Следующая" })).toHaveAttribute(
    "href",
    "/topics/mock-topic?priority=core&difficulty=middle&limit=10&offset=20",
  );
  rerender(
    <QuestionList
      pathname="/topics/mock-topic"
      filters={filters}
      page={{ ...questionPageFixture, offset: 20, limit: 10, total: 21 }}
    />,
  );
  expect(screen.getByRole("button", { name: "Следующая" })).toBeDisabled();
  expect(screen.getByRole("status")).toHaveTextContent("Вопросы 21–21 из 21");
});

test("an out-of-range page offers a first-page link without dropping filters", () => {
  render(
    <QuestionList
      pathname="/topics/mock-topic"
      filters={readQuestionFilters({ difficulty: "senior" })}
      page={{ items: [], offset: 40, limit: 20, total: 3 }}
    />,
  );
  expect(screen.getByRole("status")).toHaveTextContent(
    "На этой странице нет вопросов",
  );
  expect(
    screen.getByRole("link", { name: "К первой странице" }),
  ).toHaveAttribute("href", "/topics/mock-topic?difficulty=senior");
});
