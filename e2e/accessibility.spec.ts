import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

import { topicFixture } from "../src/tests/fixtures/catalog";
import { emptyStatisticsFixture } from "../src/tests/fixtures/statistics";
import { mockReviews } from "./support/review-contract-mock";

// Scan the rendered production app, including its shell. No excluded nodes or
// disabled rules: keyboard/XSS tests supplement what automated axe can detect.
async function checkAccessibility(page: Page, info: TestInfo, state: string) {
  await test.step(`axe: ${state}`, async () => {
    const results = await new AxeBuilder({ page }).analyze();
    await info.attach(`axe-${state}`, {
      contentType: "application/json",
      body: JSON.stringify({
        url: results.url,
        testEngine: results.testEngine,
        violations: results.violations,
        incomplete: results.incomplete,
        passedRules: results.passes.map(({ id }) => id),
      }),
    });
    expect(results.violations).toEqual([]);
  });
}

test.beforeEach(async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 700 });
});

for (const { path, ready } of [
  { path: "/dashboard", ready: "Покрытие каталога" },
  { path: "/statistics", ready: "Самооценки воспроизведения" },
  { path: "/tracks", ready: "Направления" },
  { path: `/topics/${topicFixture.slug}`, ready: "Фильтры вопросов" },
]) {
  test(`accessible loaded page ${path}`, async ({ page, isMobile }, info) => {
    await mockReviews(page);
    await page.goto(path);
    await expect(page.getByText(ready, { exact: true })).toBeVisible();
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await checkAccessibility(page, info, "loaded");
    if (isMobile) {
      await page.getByRole("button", { name: "Меню" }).click();
      await expect(
        page.getByRole("navigation", { name: "Основная навигация" }),
      ).toBeVisible();
      await checkAccessibility(page, info, "menu-open");
    }
  });
}

test("question reveal and every answer depth have accessible names and contrast", async ({
  page,
}, info) => {
  await page.goto("/questions/mock-question-001");
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeVisible();
  await checkAccessibility(page, info, "hidden-answer");
  await page.getByRole("button", { name: "Показать ответ" }).click();
  for (const depth of ["Quick", "Standard", "Deep Dive"]) {
    await page.getByRole("tab", { name: depth, exact: true }).click();
    await expect(
      page.getByRole("tabpanel", { name: depth, exact: true }),
    ).toBeVisible();
    await checkAccessibility(page, info, depth);
  }
});

test("keyboard study session preserves focus through confirmation, next and finish", async ({
  page,
}, info) => {
  await mockReviews(page);
  await page.goto("/review");
  await expect(
    page.getByRole("button", { name: "Начать повторение" }),
  ).toBeVisible();
  await checkAccessibility(page, info, "due-queue");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Перейти к содержимому" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Начать повторение" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tab", { name: "Quick" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Standard" })).toBeFocused();
  await checkAccessibility(page, info, "client-markdown");
  await page.keyboard.press("Home");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel", { name: "Quick" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: /Again/ })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.getByText(/Оценка сохранена: again/)).toBeVisible();
  await checkAccessibility(page, info, "confirmed-grade");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Следующий вопрос" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.getByRole("tablist")).toHaveCount(0);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: /MOCK_ONLY_F05 source/ }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("button", { name: "Завершить сессию" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(page.getByRole("region", { name: "Итог сессии" })).toContainText(
    "1 из 2",
  );
  await checkAccessibility(page, info, "finished");
});

test("API disconnection and empty states stay accessible without invented data", async ({
  page,
}, info) => {
  await mockReviews(page, { initiallyEmpty: true });
  let disconnected = true;
  await page.route("**/api/v1/reviews/due", (route) =>
    disconnected ? route.abort("connectionrefused") : route.fallback(),
  );
  await page.goto("/review");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Не удалось загрузить очередь",
  );
  await expect(page.getByText("No reviews due today")).toHaveCount(0);
  await checkAccessibility(page, info, "disconnected-api");
  disconnected = false;
  await page.getByRole("button", { name: "Повторить попытку" }).click();
  await expect(
    page.getByRole("heading", { name: "No reviews due today" }),
  ).toBeVisible();
  await checkAccessibility(page, info, "empty-due");
  await page.route("**/api/v1/statistics/overview", (route) =>
    route.fulfill({ json: emptyStatisticsFixture }),
  );
  await page.goto("/statistics");
  await expect(
    page.getByRole("heading", { name: "Пока нет повторённых вопросов" }),
  ).toBeVisible();
  await checkAccessibility(page, info, "empty-history");
});

for (const { path, title } of [
  { path: "/not-a-route", title: "Страница не найдена" },
  { path: "/topics/missing-topic", title: "Тема не найдена" },
  { path: "/questions/missing-question", title: "Вопрос не найден" },
]) {
  test(`accessible 404 ${path}`, async ({ page }, info) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await checkAccessibility(page, info, "not-found");
  });
}
