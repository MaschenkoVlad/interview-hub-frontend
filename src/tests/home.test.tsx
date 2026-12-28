import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import HomePage from "@/app/page";
import SettingsPage from "@/app/settings/page";

const { redirect } = vi.hoisted(() => ({ redirect: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect }));

test("the entry route redirects to the dashboard", () => {
  HomePage();
  expect(redirect).toHaveBeenCalledExactlyOnceWith("/dashboard");
});

test.each([
  {
    Page: SettingsPage,
    title: "Настройки",
    message: /нет параметров, которые можно изменить или сохранить/,
  },
])(
  "$title discloses unavailable data without study controls",
  ({ Page, title, message }) => {
    render(<Page />);
    expect(
      screen.getByRole("heading", { level: 1, name: title }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: "Раздел готовится" }),
    ).toBeInTheDocument();
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(
      /\d|%|No reviews due|Нет вопросов для повторения/,
    );
  },
);
