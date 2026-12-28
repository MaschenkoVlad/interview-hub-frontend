import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { AppShell } from "@/widgets/app-shell/app-shell";

const route = vi.hoisted(() => ({ pathname: "/dashboard" }));
vi.mock("next/navigation", () => ({ usePathname: () => route.pathname }));

beforeEach(() => {
  route.pathname = "/dashboard";
});

test("the shell has one main landmark, labeled navigation and only MVP destinations", () => {
  render(
    <AppShell>
      <h1>Содержимое</h1>
    </AppShell>,
  );

  expect(screen.getByRole("main")).toHaveAttribute("id", "main-content");
  expect(screen.getByRole("main")).toHaveAttribute("tabindex", "-1");
  const nav = screen.getByRole("navigation", { name: "Основная навигация" });
  expect(
    within(nav)
      .getAllByRole("link")
      .map((link) => link.getAttribute("href")),
  ).toEqual(["/dashboard", "/tracks", "/review", "/statistics", "/settings"]);
  expect(within(nav).getByRole("link", { name: "Обзор" })).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(
    within(nav)
      .getAllByRole("link")
      .filter((link) => link.hasAttribute("aria-current")),
  ).toHaveLength(1);
});

test.each([
  ["/topics/example-topic", "Тема"],
  ["/questions/example-id", "Вопрос"],
])(
  "%s has catalog ancestry without inventing a content title",
  (pathname, label) => {
    route.pathname = pathname;
    render(
      <AppShell>
        <h1>{label}</h1>
      </AppShell>,
    );

    const nav = screen.getByRole("navigation", { name: "Основная навигация" });
    expect(within(nav).getByRole("link", { name: "Каталог" })).toHaveAttribute(
      "aria-current",
      "location",
    );
    const breadcrumbs = screen.getByRole("navigation", {
      name: "Хлебные крошки",
    });
    expect(
      within(breadcrumbs)
        .getAllByRole("link")
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/dashboard", "/tracks"]);
    expect(within(breadcrumbs).getByText(label)).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(breadcrumbs).not.toHaveTextContent(/example/);
  },
);

test("unknown URLs do not activate a similarly named route", () => {
  route.pathname = "/tracks-missing";
  render(<AppShell>404</AppShell>);
  const nav = screen.getByRole("navigation", { name: "Основная навигация" });
  expect(
    within(nav)
      .getAllByRole("link")
      .some((link) => link.hasAttribute("aria-current")),
  ).toBe(false);
  expect(
    screen.getByRole("navigation", { name: "Хлебные крошки" }),
  ).toHaveTextContent("Страница не найдена");
});

test("Escape closes the disclosure and returns focus to its trigger", () => {
  render(<AppShell>Содержимое</AppShell>);
  const trigger = screen.getByRole("button", { name: "Меню" });
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).toHaveAttribute("aria-controls", "primary-navigation");
  fireEvent.click(trigger);
  expect(trigger).toHaveAttribute("aria-expanded", "true");
  const link = within(
    screen.getByRole("navigation", { name: "Основная навигация" }),
  ).getByRole("link", { name: "Каталог" });
  link.focus();
  fireEvent.keyDown(link, { key: "Escape" });
  expect(trigger).toHaveAttribute("aria-expanded", "false");
  expect(trigger).toHaveFocus();
});

test("pathname changes close an open disclosure, including history navigation", () => {
  const { rerender } = render(<AppShell>Содержимое</AppShell>);
  fireEvent.click(screen.getByRole("button", { name: "Меню" }));
  route.pathname = "/review";
  rerender(<AppShell>Повторение</AppShell>);
  expect(screen.getByRole("button", { name: "Меню" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  const nav = screen.getByRole("navigation", { name: "Основная навигация" });
  expect(within(nav).getByRole("link", { name: "Повторение" })).toHaveAttribute(
    "aria-current",
    "page",
  );
});
