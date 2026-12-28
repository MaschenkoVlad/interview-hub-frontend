import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import ReviewPage from "@/app/review/page";
import { queryKeys } from "@/shared/api/query-keys";
import { questionDetailFixture } from "@/tests/fixtures/catalog";
import {
  confirmedGradeFixture,
  dueReviewsFixture,
  reviewConflictFixture,
} from "@/tests/fixtures/review";
import { renderWithQuery } from "@/tests/render-with-query";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://reviews.invalid");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockReset().mockImplementation(async (input) => {
    if (!(input instanceof Request)) throw new Error("Expected Request");
    if (input.method === "POST")
      return Response.json(confirmedGradeFixture(await input.clone().json()));
    if (input.url.endsWith("/reviews/due"))
      return Response.json(dueReviewsFixture);
    const questionId = decodeURIComponent(
      new URL(input.url).pathname.split("/").at(-1)!,
    );
    return Response.json({
      ...questionDetailFixture,
      id: questionId,
      title: `Question ${questionId}`,
    });
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("loading is distinct from empty; empty queue offers new questions without fabricated history", async () => {
  let resolve!: (response: Response) => void;
  fetchMock.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  renderWithQuery(<ReviewPage />);
  expect(screen.getByRole("status")).toHaveTextContent(/Загружаем очередь/);
  expect(screen.queryByText("No reviews due today")).not.toBeInTheDocument();
  await act(async () => resolve(Response.json({ items: [] })));
  await screen.findByRole("heading", { name: "No reviews due today" });
  expect(screen.getByRole("link", { name: /Изучить новые/ })).toHaveAttribute(
    "href",
    "/tracks",
  );
  expect(
    screen.queryByRole("button", { name: "Начать повторение" }),
  ).not.toBeInTheDocument();
});

test.each(["network", 500])(
  "due %s shows retry and never claims the queue is empty",
  async (failure) => {
    if (failure === "network")
      fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    else
      fetchMock.mockResolvedValueOnce(
        Response.json(reviewConflictFixture, { status: Number(failure) }),
      );
    renderWithQuery(<ReviewPage />);
    await screen.findByRole("alert");
    expect(screen.queryByText("No reviews due today")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" }));
    await screen.findByRole("button", { name: "Начать повторение" });
    expect(
      within(
        screen.getByRole("list", { name: "Очередь повторений" }),
      ).getAllByRole("listitem"),
    ).toHaveLength(2);
  },
);

test("confirmed grades advance measured progress; new card hides answers and finish shows session counts only", async () => {
  const { client } = renderWithQuery(<ReviewPage />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Начать повторение" }),
  );
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
  fireEvent.click(
    await screen.findByRole("button", { name: "Показать ответ" }),
  );
  fireEvent.click(screen.getByRole("button", { name: /Good/ }));
  await screen.findByText(/Оценка сохранена/);
  expect(
    screen.getByText(/Оценка сохранена/).closest('[role="status"]'),
  ).toHaveFocus();
  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "1");
  expect(
    within(
      screen.getByRole("list", { name: "Оставшиеся вопросы", hidden: true }),
    ).getAllByRole("listitem", { hidden: true }),
  ).toHaveLength(1);
  // Even a stale/refreshed due read cannot replace the active session snapshot.
  act(() => client.setQueryData(queryKeys.due, { items: [] }));
  fireEvent.click(screen.getByRole("button", { name: "Следующий вопрос" }));
  await screen.findByRole("button", { name: "Показать ответ" });
  expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
  fireEvent.click(screen.getByRole("button", { name: /Hard/ }));
  await screen.findByText(/Оценка сохранена: hard/);
  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "2");
  expect(
    screen.queryByRole("button", { name: "Следующий вопрос" }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Завершить сессию" }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  expect(screen.getByRole("region", { name: "Итог сессии" })).toHaveTextContent(
    "Сохранено оценок в этой сессии: 2 из 2.",
  );
});

test("pending grade blocks finish and reveal; error/refetch retains the active question, depth and selected rating", async () => {
  let fail!: (error: Error) => void;
  const regular = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementation((input, init) =>
    input instanceof Request && input.method === "POST"
      ? new Promise((_resolve, reject) => {
          fail = reject;
        })
      : regular(input, init),
  );
  const { client } = renderWithQuery(<ReviewPage />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Начать повторение" }),
  );
  fireEvent.click(
    await screen.findByRole("button", { name: "Показать ответ" }),
  );
  fireEvent.click(screen.getByRole("tab", { name: "Standard" }));
  fireEvent.click(screen.getByRole("button", { name: /Again/ }));
  await waitFor(() =>
    expect(
      screen.getByRole("button", { name: "Завершить сессию" }),
    ).toBeDisabled(),
  );
  expect(screen.getByRole("button", { name: "Скрыть ответ" })).toBeDisabled();
  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
  await act(async () => fail(new TypeError("lost response")));
  await screen.findByRole("alert");
  act(() => client.setQueryData(queryKeys.due, { items: [] }));
  expect(screen.getByRole("tab", { name: "Standard" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  expect(screen.getByRole("button", { name: /Again/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
  expect(screen.queryByText("No reviews due today")).not.toBeInTheDocument();
});

test("missing current question has retry/exit and never advances progress", async () => {
  const regular = fetchMock.getMockImplementation()!;
  fetchMock.mockImplementation((input, init) =>
    input instanceof Request && input.url.includes("/questions/")
      ? Promise.resolve(Response.json(reviewConflictFixture, { status: 404 }))
      : regular(input, init),
  );
  renderWithQuery(<ReviewPage />);
  fireEvent.click(
    await screen.findByRole("button", { name: "Начать повторение" }),
  );
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Вопрос больше недоступен",
  );
  expect(
    screen.queryByRole("button", { name: /Good/ }),
  ).not.toBeInTheDocument();
  expect(
    screen.getByRole("button", { name: "Завершить сессию" }),
  ).toBeEnabled();
  expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
});
