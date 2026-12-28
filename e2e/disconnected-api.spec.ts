import { expect, test } from "@playwright/test";

// Explicit loopback contract mock closes the API socket; the frontend remains
// online. Browser route interception cannot simulate Server Component fetches.
for (const { path, message } of [
  {
    path: "/topics/mock-disconnected?priority=core&difficulty=middle&limit=10",
    message: "Не удалось загрузить вопросы",
  },
  {
    path: "/questions/mock-question-disconnected",
    message: "Не удалось загрузить вопрос",
  },
]) {
  test(`disconnected server API retains context and recovery: ${path}`, async ({
    page,
  }) => {
    await page.goto(path);
    const main = page.getByRole("main");
    await expect(main.getByRole("alert")).toContainText(message);
    await expect(main).not.toContainText(
      /ECONNRESET|fetch failed|socket|No reviews due/,
    );
    await expect(
      page.getByRole("button", { name: "Показать ответ" }),
    ).toHaveCount(0);
    const retry = page.getByRole("button", { name: "Повторить попытку" });
    await retry.focus();
    await page.keyboard.press("Enter");
    await expect(main.getByRole("alert")).toContainText(message);
    await expect(retry).toBeEnabled();
    await expect(page).toHaveURL(path);
    if (path.startsWith("/topics/")) {
      await expect(page.getByLabel("Приоритет")).toHaveValue("core");
      await expect(page.getByLabel("Сложность")).toHaveValue("middle");
      await expect(page.getByLabel("На странице")).toHaveValue("10");
    }
    await page
      .getByRole("navigation", { name: "Хлебные крошки" })
      .getByRole("link", { name: "Каталог" })
      .click();
    await expect(page).toHaveURL("/tracks");
    await expect(
      page.getByRole("heading", { name: "Направления" }),
    ).toBeVisible();
  });
}
