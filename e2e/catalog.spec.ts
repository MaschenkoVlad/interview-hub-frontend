import { expect, test } from "@playwright/test";

import {
  catalogQuestionsFixture,
  topicFixture,
  trackFixture,
} from "../src/tests/fixtures/catalog";

test("mock-only track → topic → question navigation opens a hidden answer", async ({
  page,
}) => {
  const browserApiRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname.startsWith("/api/v1/"))
      browserApiRequests.push(request.url());
  });
  await page.goto("/tracks");
  await expect(page).toHaveTitle("Каталог · Interview Hub");
  await page
    .getByRole("link", { name: trackFixture.title, exact: true })
    .click();
  await expect(page).toHaveURL("/tracks?track=mock-track");
  await page
    .getByRole("link", { name: topicFixture.title, exact: true })
    .click();
  await expect(page).toHaveURL("/topics/mock-topic");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    topicFixture.title,
  );
  await expect(
    page.getByRole("region", { name: "Вопросы" }).getByRole("listitem"),
  ).toHaveCount(20);
  await page
    .getByRole("link", { name: catalogQuestionsFixture[0].title, exact: true })
    .click();
  await expect(page).toHaveURL(`/questions/${catalogQuestionsFixture[0].id}`);
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeVisible();
  expect(browserApiRequests).toEqual([]);
});

test("stable pagination visits every question once and retains URL state on reload/history", async ({
  page,
}) => {
  await page.goto("/topics/mock-topic?limit=10");
  const questions = page.getByRole("region", { name: "Вопросы" });
  const ids: string[] = [];
  for (const offset of [0, 10, 20]) {
    await expect(questions.getByRole("listitem")).toHaveCount(
      Math.min(10, 23 - offset),
    );
    ids.push(
      ...(await questions
        .locator('a[href^="/questions/"]')
        .evaluateAll((links) =>
          links.map((link) => link.getAttribute("href") ?? ""),
        )),
    );
    if (offset < 20) {
      await questions.getByRole("link", { name: "Следующая" }).click();
      await expect(page).toHaveURL(
        `/topics/mock-topic?limit=10&offset=${offset + 10}`,
      );
    }
  }
  expect(ids).toEqual(
    catalogQuestionsFixture.map((question) => `/questions/${question.id}`),
  );
  expect(new Set(ids).size).toBe(23);
  await expect(
    questions.getByRole("button", { name: "Следующая" }),
  ).toBeDisabled();
  await page.reload();
  await expect(questions.getByRole("listitem")).toHaveCount(3);
  await page.goBack();
  await expect(page).toHaveURL("/topics/mock-topic?limit=10&offset=10");
  await expect(questions.getByRole("listitem")).toHaveCount(10);
  await page.goForward();
  await expect(page).toHaveURL("/topics/mock-topic?limit=10&offset=20");
  await questions.getByRole("link", { name: "Предыдущая" }).click();
  await expect(page).toHaveURL("/topics/mock-topic?limit=10&offset=10");
});

test("filters are keyboard accessible, reset the offset, and restore from URL history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/topics/mock-topic?limit=5&offset=20");
  await page
    .getByRole("combobox", { name: "Приоритет", exact: true })
    .selectOption("core");
  await page
    .getByRole("combobox", { name: "Сложность", exact: true })
    .selectOption("middle");
  const limit = page.getByRole("spinbutton", {
    name: "На странице",
    exact: true,
  });
  await limit.fill("3");
  await limit.focus();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Применить", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(
    "/topics/mock-topic?priority=core&difficulty=middle&limit=3",
  );
  const questions = page.getByRole("region", { name: "Вопросы" });
  const expected = catalogQuestionsFixture
    .filter(
      (question) =>
        question.priority === "core" && question.difficulty === "middle",
    )
    .slice(0, 3);
  for (const question of expected)
    await expect(
      questions.getByRole("link", { name: question.title, exact: true }),
    ).toBeVisible();
  await expect(questions.getByRole("listitem")).toHaveCount(3);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.reload();
  await expect(
    page.getByRole("combobox", { name: "Приоритет", exact: true }),
  ).toHaveValue("core");
  await expect(
    page.getByRole("combobox", { name: "Сложность", exact: true }),
  ).toHaveValue("middle");
  await page.goBack();
  await expect(
    page.getByRole("combobox", { name: "Приоритет", exact: true }),
  ).toHaveValue("");
  await expect(limit).toHaveValue("5");
  await page.goForward();
  await expect(
    page.getByRole("combobox", { name: "Сложность", exact: true }),
  ).toHaveValue("middle");
  await page.getByRole("button", { name: "Сбросить фильтры" }).click();
  await expect(page).toHaveURL("/topics/mock-topic");
  await expect(
    page.getByRole("combobox", { name: "Приоритет", exact: true }),
  ).toHaveValue("");
  await expect(limit).toHaveValue("20");
});

test("empty, out-of-range, missing-topic and empty-track states offer recovery", async ({
  page,
}) => {
  await page.goto("/topics/mock-empty");
  await expect(page.getByText(/Вопросы не найдены/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Следующая" })).toBeDisabled();
  await page.goto("/topics/mock-topic?difficulty=middle&offset=999");
  await expect(page.getByText("На этой странице нет вопросов.")).toBeVisible();
  await page.getByRole("link", { name: "К первой странице" }).click();
  await expect(page).toHaveURL("/topics/mock-topic?difficulty=middle");
  await page.goto("/topics/unknown-topic");
  await expect(
    page.getByRole("heading", { name: "Тема не найдена" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Вернуться в каталог" }).click();
  await expect(page).toHaveURL("/tracks");
  await page.getByRole("link", { name: "MOCK_ONLY_F04 empty track" }).click();
  await expect(
    page.getByText("Тем пока нет для выбранного направления."),
  ).toBeVisible();
  await page.getByRole("link", { name: "Все направления" }).click();
  await expect(
    page.getByRole("link", { name: topicFixture.title, exact: true }),
  ).toBeVisible();
});

test("failed question request retries in place without losing filters", async ({
  page,
}, testInfo) => {
  const url = `/topics/mock-retry-${testInfo.project.name}-${testInfo.retry}?priority=core&difficulty=middle&limit=5`;
  await page.goto(url);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Не удалось загрузить вопросы",
  );
  await expect(
    page.getByRole("combobox", { name: "Приоритет", exact: true }),
  ).toHaveValue("core");
  await page.getByRole("button", { name: "Повторить попытку" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Вопросы" }).getByRole("listitem"),
  ).toHaveCount(5);
  await expect(page).toHaveURL(url);
  await expect(
    page.getByRole("combobox", { name: "Сложность", exact: true }),
  ).toHaveValue("middle");
});

test("slow server reads announce loading before questions become available", async ({
  page,
}) => {
  await page.goto("/topics/mock-slow", { waitUntil: "commit" });
  await expect(
    page.getByRole("status", { name: "Загрузка страницы" }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Вопросы" }).getByRole("listitem"),
  ).toHaveCount(20);
  await expect(
    page.getByRole("status", { name: "Загрузка страницы" }),
  ).toHaveCount(0);
});
