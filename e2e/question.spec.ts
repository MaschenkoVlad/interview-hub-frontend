import { expect, test } from "@playwright/test";

test("hidden answer → keyboard reveal/depth → copy; refresh keeps reveal local", async ({
  page,
}) => {
  const writes: string[] = [];
  const apiMutations: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET") apiMutations.push(request.url());
  });
  await page.exposeFunction("recordCopy", (value: string) =>
    writes.push(value),
  );
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: (value: string) => Reflect.get(window, "recordCopy")(value),
      },
    });
  });
  await page.goto("/questions/mock-question-001");
  await expect(page).toHaveTitle("Вопрос · Interview Hub");
  const main = page.getByRole("main");
  await expect(main).not.toContainText(
    /MOCK_ONLY_F05 quick|MOCK_ONLY_F05 standard|MOCK_ONLY_F05 deep/,
  );
  await expect(main.getByRole("tablist")).toHaveCount(0);
  const reveal = page.getByRole("button", { name: "Показать ответ" });
  await reveal.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("button", { name: "Скрыть ответ" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  const quick = page.getByRole("tab", { name: "Quick" });
  await expect(quick).toBeFocused();
  await expect(page.getByRole("tabpanel", { name: "Quick" })).toContainText(
    "MOCK_ONLY_F05 quick",
  );
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Standard" })).toBeFocused();
  await expect(page.getByRole("tabpanel", { name: "Standard" })).toContainText(
    "MOCK_ONLY_F05 standard",
  );
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel", { name: "Standard" })).toBeFocused();
  await page
    .getByRole("button", { name: "Копировать код (javascript)" })
    .click();
  await expect(page.getByRole("status")).toContainText("Код скопирован.");
  expect(writes).toEqual([
    await page
      .getByRole("region", { name: "Блок кода: javascript" })
      .textContent(),
  ]);
  await page.getByRole("tab", { name: "Deep Dive" }).click();
  await expect(page.getByRole("tabpanel", { name: "Deep Dive" })).toContainText(
    "MOCK_ONLY_F05 deep",
  );
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toHaveAttribute("aria-expanded", "false");
  await expect(main.getByRole("tablist")).toHaveCount(0);
  expect(apiMutations).toEqual([]);
});

test("untrusted Markdown stays inert and long code fits 320px with horizontal scrolling", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const remoteRequests: string[] = [];
  page.on("request", (request) => {
    if (new URL(request.url()).hostname === "example.com")
      remoteRequests.push(request.url());
  });
  await page.goto("/questions/mock-question-001");
  await page.getByRole("button", { name: "Показать ответ" }).click();
  await page.getByRole("tab", { name: "Standard" }).click();
  const panel = page.getByRole("tabpanel", { name: "Standard" });
  await expect(
    panel.locator("script, iframe, img, svg, object, embed"),
  ).toHaveCount(0);
  await expect(panel.getByRole("link", { name: /Unsafe/ })).toHaveCount(0);
  await expect(
    panel.getByRole("link", { name: /Safe reference/ }),
  ).toHaveAttribute("rel", "noopener noreferrer");
  expect(
    await page.evaluate(() => Reflect.has(window, "markdownExecuted")),
  ).toBe(false);
  const code = page.getByRole("region", { name: "Блок кода: javascript" });
  expect(
    await code.evaluate((element) => element.scrollWidth > element.clientWidth),
  ).toBe(true);
  await code.focus();
  await page.keyboard.press("ArrowRight");
  await expect
    .poll(() => code.evaluate((element) => element.scrollLeft))
    .toBeGreaterThan(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  expect(remoteRequests).toEqual([]);
});

test("missing optional depth and unknown questions have useful states", async ({
  page,
}) => {
  await page.goto("/questions/mock-question-no-deep");
  await page.getByRole("button", { name: "Показать ответ" }).click();
  await expect(page.getByRole("tab", { name: "Deep Dive" })).toHaveCount(0);
  await expect(
    page.getByText(/Углублённый разбор пока не добавлен/),
  ).toBeVisible();
  await page.goto("/questions/missing-question");
  await expect(
    page.getByRole("heading", { name: "Вопрос не найден" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Вернуться в каталог" }).click();
  await expect(page).toHaveURL("/tracks");
});

test("question errors retry the same ID and slow reads announce loading", async ({
  page,
}, testInfo) => {
  const url = `/questions/mock-question-retry-${testInfo.project.name}-${testInfo.retry}`;
  await page.goto(url);
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "Не удалось загрузить вопрос",
  );
  await page.getByRole("button", { name: "Повторить попытку" }).click();
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeVisible();
  await expect(page).toHaveURL(url);
  await page.goto("/questions/mock-question-slow", { waitUntil: "commit" });
  await expect(
    page.getByRole("status", { name: "Загрузка страницы" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Показать ответ" }),
  ).toBeVisible();
  await expect(
    page.getByRole("status", { name: "Загрузка страницы" }),
  ).toHaveCount(0);
});
