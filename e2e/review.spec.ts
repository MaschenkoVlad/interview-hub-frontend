import { expect, test } from "@playwright/test";

import type { GradeReviewInput } from "../src/entities/review/api";
import { topicFixture, trackFixture } from "../src/tests/fixtures/catalog";
import {
  confirmedGradeFixture,
  dueReviewsFixture,
  mockNextDueAt,
  reviewConflictFixture,
} from "../src/tests/fixtures/review";
import { mockReviews } from "./support/review-contract-mock";

test("review session retries a lost committed response with one UUID, advances, finishes and reloads the persisted mock queue", async ({
  page,
}) => {
  const mock = await mockReviews(page, { loseFirstResponse: true });
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/review");
  const main = page.getByRole("main");
  const start = page.getByRole("button", { name: "Начать повторение" });
  await start.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "0");
  await expect(page.getByRole("button", { name: /Good/ })).toHaveCount(0);
  const reveal = page.getByRole("button", { name: "Показать ответ" });
  await reveal.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("tab", { name: "Standard" }).click();
  // The browser renderer uses the same sanitation/highlighting as the server reader.
  await expect(
    main.locator("script, iframe, img, svg, object, embed"),
  ).toHaveCount(0);
  await expect(
    main.getByRole("region", { name: "Блок кода: javascript" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Good/ }).click();
  await expect(main.getByRole("alert")).toContainText("не подтверждено");
  await expect(page.getByRole("button", { name: /Good/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByRole("tab", { name: "Standard" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "0");
  await expect(
    page.getByRole("button", { name: "Следующий вопрос" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Повторить попытку" }).click();
  await expect(main).toContainText("Оценка сохранена: good");
  await expect(main.locator("time")).toHaveAttribute("datetime", mockNextDueAt);
  expect(mock.actions).toHaveLength(2);
  expect(mock.actions[0]).toEqual(mock.actions[1]);
  expect(mock.actions[0].requestId).toMatch(
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
  );
  expect(mock.events.size).toBe(1);
  await expect(page.getByRole("progressbar")).toHaveAttribute("value", "1");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Следующий вопрос" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeVisible();
  await expect(page.getByRole("tablist")).toHaveCount(0);
  await page.getByRole("button", { name: "Показать ответ" }).click();
  await page.getByRole("button", { name: /Easy/ }).click();
  await expect(main).toContainText("Оценка сохранена: easy");
  expect(mock.actions[2].requestId).not.toBe(mock.actions[0].requestId);
  expect(mock.events.size).toBe(2);
  await page.getByRole("button", { name: "Завершить сессию" }).click();
  await expect(main).toContainText("Сохранено оценок в этой сессии: 2 из 2");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "No reviews due today" }),
  ).toBeVisible();
  await page.getByRole("link", { name: /Изучить новые/ }).click();
  await expect(page).toHaveURL("/tracks");
});

test("track/topic → question → reveal → grade updates due and statistics after navigation and refresh (contract mock)", async ({
  page,
}) => {
  const mock = await mockReviews(page);
  await page.goto("/statistics");
  await expect(page.getByText("Попытки за период").locator("..")).toContainText(
    "7",
  );
  await page.goto("/tracks");
  await page
    .getByRole("navigation", { name: "Выбор направления" })
    .getByRole("link", { name: trackFixture.title })
    .click();
  await expect(page).toHaveURL(`/tracks?track=${trackFixture.slug}`);
  await page
    .getByRole("link", { name: topicFixture.title, exact: true })
    .click();
  await expect(page).toHaveURL(`/topics/${topicFixture.slug}`);
  await page
    .locator(`a[href="/questions/${dueReviewsFixture.items[0].question.id}"]`)
    .click();
  await expect(page.getByRole("button", { name: /Good/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Показать ответ" }).click();
  await page.getByRole("button", { name: /Hard/ }).click();
  await expect(page.getByRole("main")).toContainText("Оценка сохранена: hard");
  expect(mock.events.size).toBe(1);
  await page
    .getByRole("banner")
    .getByRole("link", { name: "Interview Hub" })
    .click();
  await expect(
    page.getByText("К повторению сейчас").locator(".."),
  ).toContainText("1");
  await page.getByRole("link", { name: "Продолжить повторение" }).click();
  await expect(page).toHaveURL("/review");
  await expect(
    page
      .getByRole("list", { name: "Очередь повторений" })
      .getByRole("listitem"),
  ).toHaveCount(1);
  await page.reload();
  await expect(
    page.getByRole("list", { name: "Очередь повторений" }),
  ).toContainText(dueReviewsFixture.items[1].question.title);
  await expect(
    page.getByRole("list", { name: "Очередь повторений" }),
  ).not.toContainText(dueReviewsFixture.items[0].question.title);
  await page.goto("/statistics");
  await expect(page.getByText("Попытки за период").locator("..")).toContainText(
    "8",
  );
  await expect(
    page.getByText("Hard — вспомнил с трудом").locator(".."),
  ).toContainText("3");
  await page.reload();
  await expect(page.getByText("Попытки за период").locator("..")).toContainText(
    "8",
  );
  await page.goto("/dashboard");
  await expect(
    page.getByText("К повторению сейчас").locator(".."),
  ).toContainText("1");
});

test("due failure retries to a real empty mock response without invented session progress", async ({
  page,
}) => {
  await mockReviews(page, { initiallyEmpty: true, firstDueError: true });
  await page.goto("/review");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Не удалось загрузить очередь",
  );
  await expect(
    page.getByRole("heading", { name: "No reviews due today" }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Повторить попытку" }).click();
  await expect(
    page.getByRole("heading", { name: "No reviews due today" }),
  ).toBeVisible();
  await expect(page.getByRole("progressbar")).toHaveCount(0);
});

test("pending grade prevents duplicate requests and conflict preserves the action for retry", async ({
  page,
}) => {
  await mockReviews(page);
  const inputs: GradeReviewInput[] = [];
  let release!: () => void;
  const responseReady = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/v1/reviews/grade", async (route) => {
    const input: GradeReviewInput = route.request().postDataJSON();
    inputs.push(input);
    await responseReady;
    return route.fulfill({
      status: inputs.length === 1 ? 409 : 200,
      json:
        inputs.length === 1
          ? reviewConflictFixture
          : confirmedGradeFixture(input),
    });
  });
  await page.goto("/review");
  await page.getByRole("button", { name: "Начать повторение" }).click();
  await page.getByRole("button", { name: "Показать ответ" }).click();
  await page.getByRole("button", { name: /Again/ }).click();
  await expect(
    page.getByRole("button", { name: "Скрыть ответ" }),
  ).toBeDisabled();
  await expect(page.getByRole("button", { name: /Again/ })).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Завершить сессию" }),
  ).toBeDisabled();
  await expect.poll(() => inputs.length).toBe(1);
  release();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Конфликт",
  );
  await page.getByRole("button", { name: "Повторить попытку" }).click();
  await expect(page.getByRole("main")).toContainText("Оценка сохранена: again");
  expect(inputs[1]).toEqual(inputs[0]);
});
