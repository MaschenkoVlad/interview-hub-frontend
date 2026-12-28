import { act, fireEvent, screen } from "@testing-library/react";
import { renderWithQuery as render } from "@/tests/render-with-query";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { refresh, notFound } = vi.hoisted(() => ({
  refresh: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh }),
  notFound,
}));

import QuestionNotFound from "@/app/questions/[id]/not-found";
import { errorFixtures, questionDetailFixture } from "@/tests/fixtures/catalog";
import { QuestionReader } from "@/widgets/question/question-reader";

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  vi.stubEnv("API_INTERNAL_URL", "http://questions.invalid");
  vi.stubGlobal("fetch", fetchMock);
  fetchMock
    .mockReset()
    .mockImplementation(async () => Response.json(questionDetailFixture));
  refresh.mockClear();
  notFound.mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("reads the stable ID uncached, shows metadata/references and hides all answer depths until reveal", async () => {
  render(await QuestionReader({ questionId: "stable/id ?#" }));
  const input = fetchMock.mock.calls[0][0];
  expect(input).toBeInstanceOf(Request);
  if (!(input instanceof Request)) throw new Error("Expected Request");
  expect(input.url).toBe(
    "http://questions.invalid/api/v1/questions/stable%2Fid%20%3F%23",
  );
  expect(input.cache).toBe("no-store");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    questionDetailFixture.title,
  );
  expect(screen.getByText("Middle")).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: /MOCK_ONLY_F05 source/ }),
  ).toHaveAttribute("rel", "noopener noreferrer");
  expect(
    screen.queryByRole("link", { name: "Unsafe source" }),
  ).not.toBeInTheDocument();
  expect(document.body).not.toHaveTextContent(
    /MOCK_ONLY_F05 quick|MOCK_ONLY_F05 standard|MOCK_ONLY_F05 deep/,
  );
  expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: /Good/ }),
  ).not.toBeInTheDocument();
  const reveal = screen.getByRole("button", { name: "Показать ответ" });
  reveal.focus();
  fireEvent.click(reveal);
  expect(reveal).toHaveFocus();
  expect(reveal).toHaveAttribute("aria-expanded", "true");
  expect(screen.getByRole("tabpanel", { name: "Quick" })).toHaveTextContent(
    "MOCK_ONLY_F05 quick",
  );
  expect(document.body).not.toHaveTextContent(
    /MOCK_ONLY_F05 standard|MOCK_ONLY_F05 deep/,
  );
  fireEvent.click(screen.getByRole("tab", { name: "Standard" }));
  expect(screen.getByRole("tabpanel", { name: "Standard" })).toHaveTextContent(
    "MOCK_ONLY_F05 standard",
  );
  expect(screen.getByRole("table")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Deep Dive" }));
  expect(screen.getByRole("tabpanel", { name: "Deep Dive" })).toHaveTextContent(
    "MOCK_ONLY_F05 deep",
  );
  fireEvent.click(reveal);
  expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
  expect(fetchMock).toHaveBeenCalledOnce();
  expect(document.body).not.toHaveTextContent(
    /mastery|Освоено|Оценить|again|hard|good|easy/,
  );
});

test("tabs support arrows, wrapping, Home/End and a labelled focusable panel", async () => {
  render(await QuestionReader({ questionId: questionDetailFixture.id }));
  fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
  const quick = screen.getByRole("tab", { name: "Quick" });
  quick.focus();
  fireEvent.keyDown(quick, { key: "ArrowLeft" });
  const deep = screen.getByRole("tab", { name: "Deep Dive" });
  expect(deep).toHaveFocus();
  expect(deep).toHaveAttribute("aria-selected", "true");
  fireEvent.keyDown(deep, { key: "ArrowRight" });
  expect(quick).toHaveFocus();
  fireEvent.keyDown(quick, { key: "End" });
  expect(deep).toHaveFocus();
  fireEvent.keyDown(deep, { key: "Home" });
  expect(quick).toHaveFocus();
  fireEvent.keyDown(quick, { key: "ArrowRight" });
  expect(screen.getByRole("tab", { name: "Standard" })).toHaveFocus();
  expect(quick).toHaveAttribute("tabindex", "-1");
  expect(screen.getByRole("tabpanel", { name: "Standard" })).toHaveAttribute(
    "tabindex",
    "0",
  );
});

test("reveal and tabs keep valid ARIA targets through hide and reveal", async () => {
  render(await QuestionReader({ questionId: questionDetailFixture.id }));
  const reveal = screen.getByRole("button", { name: "Показать ответ" });
  const answerId = reveal.getAttribute("aria-controls");
  expect(answerId).toBeTruthy();
  const answer = document.getElementById(answerId!);
  expect(answer).not.toBeVisible();
  expect(answer).toBeEmptyDOMElement();
  for (let cycle = 0; cycle < 2; cycle++) {
    fireEvent.click(reveal);
    expect(answer).toBeVisible();
    const tabs = screen.getAllByRole("tab");
    for (const tab of tabs) {
      fireEvent.click(tab);
      const panel = screen.getByRole("tabpanel", { name: tab.textContent! });
      expect(tab).toHaveAttribute("aria-controls", panel.id);
      expect(panel).toHaveAttribute("aria-labelledby", tab.id);
      expect(tab).toHaveAttribute("aria-selected", "true");
      expect(tabs.filter((item) => item.tabIndex === 0)).toEqual([tab]);
    }
    fireEvent.click(reveal);
    expect(reveal).toHaveAttribute("aria-expanded", "false");
    expect(answer).not.toBeVisible();
    expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
  }
});

test.each([undefined, "", " \n "])(
  "missing/empty Deep Dive (%s) has no empty tab and explains the fallback",
  async (deepDive) => {
    fetchMock.mockResolvedValue(
      Response.json({
        ...questionDetailFixture,
        answer: { ...questionDetailFixture.answer, deepDive },
      }),
    );
    render(await QuestionReader({ questionId: questionDetailFixture.id }));
    fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
    expect(
      screen.queryByRole("tab", { name: "Deep Dive" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText(/Углублённый разбор пока не добавлен/),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("tabpanel", { name: "Quick" }),
    ).not.toBeEmptyDOMElement();
  },
);

test("empty required answer sections show recovery text", async () => {
  fetchMock.mockResolvedValue(
    Response.json({
      ...questionDetailFixture,
      answer: { quick: " ", standard: "" },
      sourceLinks: [],
    }),
  );
  render(await QuestionReader({ questionId: questionDetailFixture.id }));
  expect(
    screen.queryByRole("region", { name: "Источники" }),
  ).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
  expect(
    screen.getByText(/Краткий ответ пока не добавлен/),
  ).toBeInTheDocument();
  fireEvent.click(screen.getByRole("tab", { name: "Standard" }));
  expect(
    screen.getByText(/Подробный ответ пока не добавлен/),
  ).toBeInTheDocument();
});

test("changing question identity resets reveal instead of exposing the next answer", async () => {
  const { rerender } = render(
    await QuestionReader({ questionId: questionDetailFixture.id }),
  );
  fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
  fetchMock.mockResolvedValue(
    Response.json({ ...questionDetailFixture, id: "next-question" }),
  );
  rerender(await QuestionReader({ questionId: "next-question" }));
  expect(
    screen.getByRole("button", { name: "Показать ответ" }),
  ).toHaveAttribute("aria-expanded", "false");
  expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
});

test("unknown question invokes notFound with catalog recovery", async () => {
  fetchMock.mockResolvedValue(
    Response.json(errorFixtures[404], { status: 404 }),
  );
  await expect(QuestionReader({ questionId: "missing" })).rejects.toThrow(
    "NEXT_NOT_FOUND",
  );
  expect(notFound).toHaveBeenCalledOnce();
  render(<QuestionNotFound />);
  expect(
    screen.getByRole("heading", { name: "Вопрос не найден" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Вернуться в каталог" }),
  ).toHaveAttribute("href", "/tracks");
});

test.each([422, 500, "network", "invalid-json", "empty-response"])(
  "failure %s is retryable with no raw diagnostics or fake question",
  async (failure) => {
    if (failure === "network")
      fetchMock.mockRejectedValue(new TypeError("private diagnostic"));
    else if (failure === "invalid-json")
      fetchMock.mockResolvedValue(new Response("private diagnostic"));
    else if (failure === "empty-response")
      fetchMock.mockResolvedValue(Response.json(null));
    else
      fetchMock.mockResolvedValue(
        Response.json(errorFixtures[500], { status: Number(failure) }),
      );
    render(await QuestionReader({ questionId: "failed-question" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Не удалось загрузить вопрос",
    );
    expect(document.body).not.toHaveTextContent(/private diagnostic|MOCK_ONLY/);
    expect(
      screen.queryByRole("button", { name: "Показать ответ" }),
    ).not.toBeInTheDocument();
    expect(notFound).not.toHaveBeenCalled();
    await act(async () =>
      fireEvent.click(
        screen.getByRole("button", { name: "Повторить попытку" }),
      ),
    );
    expect(refresh).toHaveBeenCalledOnce();
  },
);
