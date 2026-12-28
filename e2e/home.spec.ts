import { expect, test } from "@playwright/test";
import { emptyStatisticsFixture } from "../src/tests/fixtures/statistics";

test.beforeEach(async ({ page }) => {
  await page.route("**/api/v1/statistics/overview", (route) =>
    route.fulfill({ json: emptyStatisticsFixture }),
  );
});

test("the entry route opens the honest dashboard", async ({ page }) => {
  const response = await page.goto("/");

  expect(response?.status()).toBe(200);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page).toHaveTitle("Обзор · Interview Hub");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(
    page.getByRole("heading", { level: 1, name: "Обзор" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Пока нет повторённых вопросов" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Открыть каталог" }).click();
  await expect(page).toHaveURL(/\/tracks$/);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("keyboard users can skip to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");

  const skipLink = page.getByRole("link", { name: "Перейти к содержимому" });
  await expect(skipLink).toBeFocused();
  await expect(skipLink).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
});

const routes = [
  { path: "/dashboard", title: "Обзор" },
  { path: "/tracks", title: "Каталог" },
  { path: "/topics/mock-topic", title: "Тема" },
  { path: "/questions/example-id", title: "Вопрос" },
  { path: "/review", title: "Повторение" },
  { path: "/statistics", title: "Статистика" },
  { path: "/settings", title: "Настройки" },
];

for (const { path, title } of routes.filter(
  ({ path }) =>
    path !== "/dashboard" &&
    path !== "/statistics" &&
    path !== "/tracks" &&
    path !== "/review" &&
    !path.startsWith("/topics/") &&
    !path.startsWith("/questions/"),
)) {
  test(`${path} supports direct entry without Backend or fabricated data`, async ({
    page,
  }) => {
    const apiRequests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname.startsWith("/api/"))
        apiRequests.push(request.url());
    });
    const response = await page.goto(path);
    expect(response?.status()).toBe(200);
    await expect(page).toHaveTitle(`${title} · Interview Hub`);
    const main = page.getByRole("main");
    await expect(
      main.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
    await expect(
      main.getByRole("heading", { name: "Раздел готовится" }),
    ).toBeVisible();
    await expect(main).not.toContainText(
      /\d|%|No reviews due|Нет вопросов для повторения/,
    );
    await expect(main.getByRole("button")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    expect(apiRequests).toEqual([]);
  });
}

test("primary navigation works and follows browser history", async ({
  page,
  isMobile,
}) => {
  await page.goto("/dashboard");
  const menu = page.getByRole("button", { name: "Меню" });
  const navigation = page.getByRole("navigation", {
    name: "Основная навигация",
  });

  for (const { path, title } of routes.filter(
    ({ path }) =>
      !path.startsWith("/topics/") && !path.startsWith("/questions/"),
  )) {
    if (isMobile) await menu.click();
    await navigation.getByRole("link", { name: title, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(
      page.getByRole("heading", { level: 1, name: title }),
    ).toBeVisible();
    if (isMobile) {
      await expect(menu).toHaveAttribute("aria-expanded", "false");
      await expect(navigation).toBeHidden();
      await menu.click();
    }
    await expect(
      navigation.getByRole("link", { name: title, exact: true }),
    ).toHaveAttribute("aria-current", "page");
    if (isMobile) await menu.click();
  }

  if (isMobile) await menu.click();
  await page.goBack();
  await expect(page).toHaveURL("/statistics");
  if (isMobile) {
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await menu.click();
  }
  await expect(
    navigation.getByRole("link", { name: "Статистика" }),
  ).toHaveAttribute("aria-current", "page");
  await page.goForward();
  await expect(page).toHaveURL("/settings");
  if (isMobile) await expect(menu).toHaveAttribute("aria-expanded", "false");
});

test("navigation is keyboard accessible with visible focus and mobile Escape recovery", async ({
  page,
  isMobile,
}) => {
  await page.goto("/dashboard");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("banner").getByRole("link", { name: "Interview Hub" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");

  const menu = page.getByRole("button", { name: "Меню" });
  const navigation = page.getByRole("navigation", {
    name: "Основная навигация",
  });
  if (isMobile) {
    await expect(menu).toBeFocused();
    await expect(navigation).toBeHidden();
    await page.keyboard.press("Enter");
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Tab");
    await expect(navigation.getByRole("link", { name: "Обзор" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeFocused();
    await expect(navigation).toBeHidden();
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
  }
  await expect(navigation.getByRole("link", { name: "Обзор" })).toBeFocused();
  await page.keyboard.press("Tab");
  const catalog = navigation.getByRole("link", { name: "Каталог" });
  await expect(catalog).toBeFocused();
  expect(
    await catalog.evaluate((element) => getComputedStyle(element).outlineStyle),
  ).not.toBe("none");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL("/tracks");
  if (isMobile) {
    await expect(navigation).toBeHidden();
    // Closing the menu must not strand focus on one of its hidden links.
    expect(
      await page
        .locator("#primary-navigation")
        .evaluate((element) => element.contains(document.activeElement)),
    ).toBe(false);
  }
});

test("detail breadcrumbs link back to the catalog without claiming content exists", async ({
  page,
}) => {
  for (const { path, title } of routes.filter(
    ({ path }) => path.startsWith("/topics/") || path.startsWith("/questions/"),
  )) {
    await page.goto(path);
    const breadcrumbs = page.getByRole("navigation", {
      name: "Хлебные крошки",
    });
    await expect(breadcrumbs.locator('[aria-current="page"]')).toHaveText(
      title,
    );
    await expect(breadcrumbs).not.toContainText("example");
    await breadcrumbs.getByRole("link", { name: "Каталог" }).click();
    await expect(page).toHaveURL("/tracks");
  }
});

test("unknown and deferred routes return 404 with a working way home", async ({
  page,
}) => {
  for (const path of ["/does-not-exist", "/quiz", "/sprint", "/imports"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "Страница не найдена" }),
    ).toBeVisible();
    await expect(
      page.locator('a[href="/quiz"], a[href="/sprint"], a[href="/imports"]'),
    ).toHaveCount(0);
    await page.getByRole("link", { name: "Вернуться к обзору" }).click();
    await expect(page).toHaveURL("/dashboard");
  }
});

test("the shell and menu fit a narrow viewport and respect reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/statistics");
  const menu = page.getByRole("button", { name: "Меню" });
  await menu.click();
  await expect(
    page.getByRole("navigation", { name: "Основная навигация" }),
  ).toBeVisible();
  expect(
    await menu.evaluate((element) => element.getBoundingClientRect().height),
  ).toBeGreaterThanOrEqual(44);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await menu.click();
  await expect(
    page.getByRole("heading", { level: 1, name: "Статистика" }),
  ).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
