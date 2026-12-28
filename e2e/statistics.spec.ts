import { expect, test } from "@playwright/test";
import {
  emptyStatisticsFixture,
  statisticsFixture,
} from "../src/tests/fixtures/statistics";

// Explicit F-07 contract mocks; no actual Backend metrics or persistence claim.
test.use({ timezoneId: "America/New_York" });

test("dashboard starts review; statistics uses profile timezone and fits 320px", async ({
  page,
}) => {
  await page.route("**/api/v1/statistics/overview", (route) =>
    route.fulfill({ json: statisticsFixture }),
  );
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/dashboard");
  const continueReview = page.getByRole("link", {
    name: "Продолжить повторение",
  });
  await continueReview.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/review");
  await page.goto("/statistics");
  await expect(
    page.getByRole("heading", { name: "Самооценки воспроизведения" }),
  ).toBeVisible();
  const period = page.getByRole("region", { name: "Период отчёта" });
  await expect(period).toContainText("Europe/Kyiv");
  await expect(period.locator("time").first()).toHaveText(
    "2 дек. 2026 г., 00:00",
  );
  await expect(page.getByText("Покрытие каталога").locator("..")).toContainText(
    "17,4%",
  );
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const topic = page
    .getByRole("main")
    .getByRole("link", { name: statisticsFixture.topics[0].title });
  await topic.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(`/topics/${statisticsFixture.topics[0].slug}`);
});

for (const path of ["/dashboard", "/statistics"]) {
  test(`${path}: loading → network error → manual retry → API zeros`, async ({
    page,
  }) => {
    let release!: () => void;
    const ready = new Promise<void>((resolve) => {
      release = resolve;
    });
    let reads = 0;
    await page.route("**/api/v1/statistics/overview", async (route) => {
      if (++reads === 1) {
        await ready;
        return route.abort("failed");
      }
      return route.fulfill({ json: emptyStatisticsFixture });
    });
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByRole("status")).toHaveText("Загружаем статистику…");
    await expect(main.getByText("К повторению сейчас")).toHaveCount(0);
    release();
    await expect(main.getByRole("alert")).toContainText(
      "Не удалось загрузить актуальную статистику",
    );
    await expect(main.getByText("К повторению сейчас")).toHaveCount(0);
    const retry = main.getByRole("button", { name: "Повторить попытку" });
    await retry.focus();
    await page.keyboard.press("Enter");
    await expect(
      main.getByRole("heading", { name: "Пока нет повторённых вопросов" }),
    ).toBeVisible();
    await expect(
      main.getByText("К повторению сейчас").locator(".."),
    ).toHaveText("К повторению сейчас0");
    await expect(main.getByText("Попытки за период").locator("..")).toHaveText(
      "Попытки за период0",
    );
    await expect(
      main.getByRole("link", { name: "Продолжить повторение" }),
    ).toHaveCount(0);
    await page.reload();
    await expect(main.getByText("Покрытие каталога").locator("..")).toHaveText(
      "Покрытие каталога0%",
    );
  });
}
