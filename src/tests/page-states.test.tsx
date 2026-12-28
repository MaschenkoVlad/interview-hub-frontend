import { fireEvent, render, screen, within } from "@testing-library/react";
import { expect, test, vi } from "vitest";

import ErrorPage from "@/app/error";
import Loading from "@/app/loading";
import NotFound from "@/app/not-found";
import { InlineError } from "@/shared/ui/inline-error";

test("loading announces progress while decorative skeletons stay hidden from assistive technology", () => {
  render(<Loading />);
  const status = screen.getByRole("status", { name: "Загрузка страницы" });
  expect(status).toHaveTextContent("Загрузка страницы…");
  expect(status.querySelectorAll('[aria-hidden="true"]')).toHaveLength(4);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("route errors use safe feedback, allow recovery and keep a way home", () => {
  const retry = vi.fn();
  render(
    <ErrorPage error={new Error("Private server diagnostic")} retry={retry} />,
  );
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
    "Не удалось открыть страницу",
  );
  expect(screen.getByRole("alert")).toHaveTextContent("Произошла ошибка");
  expect(document.body).not.toHaveTextContent("Private server diagnostic");
  fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" }));
  expect(retry).toHaveBeenCalledOnce();
  expect(
    screen.getByRole("link", { name: "Вернуться к обзору" }),
  ).toHaveAttribute("href", "/dashboard");
});

test("inline feedback remains visible while a pending retry disables repeated clicks", () => {
  const retry = vi.fn();
  const { rerender } = render(
    <InlineError
      message="Не удалось загрузить данные."
      onRetry={retry}
      retrying
    />,
  );
  const alert = screen.getByRole("alert");
  const button = within(alert).getByRole("button", { name: "Повторяем…" });
  expect(button).toBeDisabled();
  fireEvent.click(button);
  expect(retry).not.toHaveBeenCalled();
  expect(alert).toHaveTextContent("Не удалось загрузить данные.");
  rerender(
    <InlineError message="Не удалось загрузить данные." onRetry={retry} />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Повторить попытку" }));
  expect(retry).toHaveBeenCalledOnce();
});

test("404 explains the missing page and provides a working destination", () => {
  render(<NotFound />);
  expect(
    screen.getByRole("heading", { level: 1, name: "Страница не найдена" }),
  ).toBeInTheDocument();
  expect(
    screen.getByRole("link", { name: "Вернуться к обзору" }),
  ).toHaveAttribute("href", "/dashboard");
});
