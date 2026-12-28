import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { FilterQuestions } from "@/features/filter-questions/filter-questions";
import {
  questionListHref,
  readQuestionFilters,
} from "@/features/filter-questions/query";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => push.mockReset());

test("parses only documented filters and serializes a reproducible URL", () => {
  const filters = readQuestionFilters({
    priority: "core",
    difficulty: "senior",
    offset: "40",
    limit: "10",
    topicId: "untrusted-other-topic",
    sort: "random",
  });
  expect(filters).toEqual({
    priority: "core",
    difficulty: "senior",
    offset: 40,
    limit: 10,
  });
  expect(questionListHref("/topics/mock-topic", filters)).toBe(
    "/topics/mock-topic?priority=core&difficulty=senior&limit=10&offset=40",
  );
  expect(questionListHref("/topics/mock-topic", readQuestionFilters({}))).toBe(
    "/topics/mock-topic",
  );
});

test.each([
  [
    {
      priority: "toString",
      difficulty: "expert",
      limit: "NaN",
      offset: "Infinity",
    },
    20,
    0,
  ],
  [
    {
      priority: ["core", "optional"],
      difficulty: ["junior"],
      limit: ["1", "2"],
      offset: ["20"],
    },
    20,
    0,
  ],
  [{ limit: "-5", offset: "-10" }, 20, 0],
  [{ limit: "0", offset: "0" }, 1, 0],
  [{ limit: "500", offset: "30" }, 100, 30],
  [{ limit: "1.5", offset: "2e3" }, 20, 0],
  [{ limit: "9007199254740992", offset: "9007199254740992" }, 20, 0],
])(
  "normalizes malformed or out-of-bounds URL input %j",
  (params, limit, offset) => {
    expect(readQuestionFilters(params)).toEqual({
      priority: undefined,
      difficulty: undefined,
      limit,
      offset,
    });
  },
);

test("applies drafts explicitly, resetting pagination while preserving both selected filters", async () => {
  render(
    <FilterQuestions
      pathname="/topics/mock-topic"
      filters={readQuestionFilters({ priority: "important", offset: "40" })}
    />,
  );
  expect(screen.getByLabelText("Приоритет")).toHaveValue("important");
  fireEvent.change(screen.getByLabelText("Приоритет"), {
    target: { value: "core" },
  });
  fireEvent.change(screen.getByLabelText("Сложность"), {
    target: { value: "middle" },
  });
  fireEvent.change(screen.getByLabelText("На странице"), {
    target: { value: "5" },
  });
  expect(push).not.toHaveBeenCalled();
  await act(async () =>
    fireEvent.submit(screen.getByRole("form", { name: "Фильтры вопросов" })),
  );
  expect(push).toHaveBeenCalledExactlyOnceWith(
    "/topics/mock-topic?priority=core&difficulty=middle&limit=5",
  );
});

test("reset clears filters and offset through navigation", async () => {
  render(
    <FilterQuestions
      pathname="/topics/mock-topic"
      filters={readQuestionFilters({ priority: "core", offset: "40" })}
    />,
  );
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Сбросить фильтры" })),
  );
  expect(push).toHaveBeenCalledExactlyOnceWith("/topics/mock-topic");
});

test("reset also clears unsaved drafts when the URL has no applied filters", async () => {
  render(
    <FilterQuestions
      pathname="/topics/mock-topic"
      filters={readQuestionFilters({})}
    />,
  );
  fireEvent.change(screen.getByLabelText("Приоритет"), {
    target: { value: "core" },
  });
  fireEvent.change(screen.getByLabelText("На странице"), {
    target: { value: "5" },
  });
  await act(async () =>
    fireEvent.click(screen.getByRole("button", { name: "Сбросить фильтры" })),
  );
  expect(screen.getByLabelText("Приоритет")).toHaveValue("");
  expect(screen.getByLabelText("На странице")).toHaveValue(20);
});

test("a pending filter transition disables controls and announces loading", async () => {
  let resolve!: () => void;
  const navigation = new Promise<void>((done) => {
    resolve = done;
  });
  push.mockReturnValue(navigation);
  render(
    <FilterQuestions
      pathname="/topics/mock-topic"
      filters={readQuestionFilters({})}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Применить" }));
  expect(screen.getByRole("form")).toHaveAttribute("aria-busy", "true");
  expect(screen.getByRole("status")).toHaveTextContent("Загрузка вопросов");
  expect(screen.getByLabelText("Приоритет")).toBeDisabled();
  expect(
    screen.getByRole("button", { name: "Сбросить фильтры" }),
  ).toBeDisabled();
  await act(async () => resolve());
  expect(screen.getByLabelText("Приоритет")).toBeEnabled();
});
