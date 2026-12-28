import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { GradeReviewInput } from "@/entities/review/api";
import { queryKeys } from "@/shared/api/query-keys";
import {
  confirmedGradeFixture,
  dueReviewsFixture,
  mockNextDueAt,
  reviewConflictFixture,
} from "@/tests/fixtures/review";
import { renderWithQuery } from "@/tests/render-with-query";
import { QuestionStudy } from "@/widgets/question/question-study";

const fetchMock = vi.fn<typeof fetch>();
const questionId = dueReviewsFixture.items[0].question.id;
const uuid = "9aff4014-6ef1-4a2a-ad47-6d4005a8d591";
const secondUuid = "8aff4014-6ef1-4a2a-ad47-6d4005a8d591";

function study(id = questionId) {
  return (
    <QuestionStudy
      key={id}
      questionId={id}
      quick={<p>MOCK_ONLY_F06 quick</p>}
      standard={<p>MOCK_ONLY_F06 standard</p>}
    />
  );
}
function reveal() {
  fireEvent.click(screen.getByRole("button", { name: "Показать ответ" }));
}
function choose() {
  fireEvent.click(screen.getByRole("button", { name: /Good/ }));
}
async function requestBody(call = 0): Promise<GradeReviewInput> {
  const request = fetchMock.mock.calls[call][0];
  if (!(request instanceof Request)) throw new Error("Expected Request");
  return request.clone().json();
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_API_BASE_URL", "http://reviews.invalid");
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(crypto, "randomUUID")
    .mockReturnValueOnce(uuid)
    .mockReturnValue(secondUuid);
  fetchMock.mockReset().mockImplementation(async (input) => {
    if (!(input instanceof Request)) throw new Error("Expected Request");
    return Response.json(confirmedGradeFixture(await input.clone().json()));
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

test("requires reveal, blocks same-tick double clicks and only removes/invalidates after confirmation", async () => {
  let resolve!: (response: Response) => void;
  fetchMock.mockImplementation(
    () =>
      new Promise((done) => {
        resolve = done;
      }),
  );
  const { client } = renderWithQuery(study());
  client.setQueryData(queryKeys.due, dueReviewsFixture);
  client.setQueryData(queryKeys.statistics, { sentinel: "cached" });
  client.setQueryData(queryKeys.question(questionId), { sentinel: "cached" });
  client.setQueryData(["unrelated"], "keep");
  const invalidate = vi.spyOn(client, "invalidateQueries");
  expect(
    screen.queryByRole("button", { name: /Good/ }),
  ).not.toBeInTheDocument();
  reveal();
  const good = screen.getByRole("button", { name: /Good/ });
  act(() => {
    good.click();
    good.click();
  });
  await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
  expect(crypto.randomUUID).toHaveBeenCalledOnce();
  expect(await requestBody()).toEqual({
    questionId,
    rating: "good",
    requestId: uuid,
  });
  expect(good).toBeDisabled();
  expect(screen.getByRole("button", { name: "Скрыть ответ" })).toBeDisabled();
  expect(client.getQueryData(queryKeys.due)).toEqual(dueReviewsFixture);
  expect(invalidate).not.toHaveBeenCalled();
  expect(screen.queryByText(/Оценка сохранена/)).not.toBeInTheDocument();
  await act(async () =>
    resolve(Response.json(confirmedGradeFixture(await requestBody()))),
  );
  await screen.findByText(/Оценка сохранена: good/);
  expect(document.querySelector("time")).toHaveAttribute(
    "datetime",
    mockNextDueAt,
  );
  expect(client.getQueryData(queryKeys.due)).toEqual({
    items: dueReviewsFixture.items.slice(1),
  });
  for (const queryKey of [
    queryKeys.due,
    queryKeys.statistics,
    queryKeys.question(questionId),
  ]) {
    expect(invalidate).toHaveBeenCalledWith({ queryKey });
    expect(client.getQueryState(queryKey)?.isInvalidated).toBe(true);
  }
  expect(client.getQueryState(["unrelated"])?.isInvalidated).toBe(false);
});

test.each(["network", 409, 500, 404, 422, "invalid-result"])(
  "%s keeps rating, depth, card and UUID; retry is the same intended action",
  async (failure) => {
    if (failure === "network")
      fetchMock.mockRejectedValueOnce(new TypeError("lost response"));
    else if (failure === "invalid-result")
      fetchMock.mockResolvedValueOnce(Response.json({ nextDueAt: "invented" }));
    else
      fetchMock.mockResolvedValueOnce(
        Response.json(reviewConflictFixture, { status: Number(failure) }),
      );
    const { client } = renderWithQuery(study());
    client.setQueryData(queryKeys.due, dueReviewsFixture);
    const invalidate = vi.spyOn(client, "invalidateQueries");
    reveal();
    fireEvent.click(screen.getByRole("tab", { name: "Standard" }));
    choose();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      failure === 409 ? /Конфликт/ : /не подтверждено/,
    );
    expect(document.body).not.toHaveTextContent(
      /Private conflict|Оценка сохранена/,
    );
    expect(screen.getByRole("tab", { name: "Standard" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("button", { name: /Good/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(client.getQueryData(queryKeys.due)).toEqual(dueReviewsFixture);
    expect(invalidate).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Easy/ }));
    expect(fetchMock).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" }));
    await screen.findByText(/Оценка сохранена/);
    expect(await requestBody(1)).toEqual(await requestBody(0));
    expect(crypto.randomUUID).toHaveBeenCalledOnce();
  },
);

test("hide/reveal preserves an unresolved action; a different question gets a new UUID and hidden answer", async () => {
  fetchMock.mockRejectedValueOnce(new TypeError("offline"));
  const { rerender } = renderWithQuery(study());
  reveal();
  choose();
  await screen.findByRole("alert");
  fireEvent.click(screen.getByRole("button", { name: "Скрыть ответ" }));
  reveal();
  expect(screen.getByRole("button", { name: /Good/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" }));
  await screen.findByText(/Оценка сохранена/);
  rerender(study("second-question"));
  expect(
    screen.queryByRole("button", { name: /Good/ }),
  ).not.toBeInTheDocument();
  reveal();
  choose();
  await screen.findByText(/Оценка сохранена/);
  expect(await requestBody(2)).toEqual({
    questionId: "second-question",
    rating: "good",
    requestId: secondUuid,
  });
  expect(crypto.randomUUID).toHaveBeenCalledTimes(2);
});

test.each([
  { questionId: "wrong" },
  { requestId: secondUuid },
  { rating: "easy" },
  { nextDueAt: "2026-12-20T15:30:00" },
  { nextDueAt: "invalid" },
])(
  "does not confirm a mismatching or unzoned response: %j",
  async (override) => {
    fetchMock.mockResolvedValueOnce(
      Response.json({
        ...confirmedGradeFixture({
          questionId,
          rating: "good",
          requestId: uuid,
        }),
        ...override,
      }),
    );
    const { client } = renderWithQuery(study());
    client.setQueryData(queryKeys.due, dueReviewsFixture);
    reveal();
    choose();
    await screen.findByRole("alert");
    expect(client.getQueryData(queryKeys.due)).toEqual(dueReviewsFixture);
    expect(screen.queryByText(/Оценка сохранена/)).not.toBeInTheDocument();
  },
);
