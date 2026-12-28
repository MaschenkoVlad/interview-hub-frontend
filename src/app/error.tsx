"use client";

import Link from "next/link";
import { useTransition } from "react";

import { InlineError } from "@/shared/ui/inline-error";

export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const [retrying, startTransition] = useTransition();

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">
        Не удалось открыть страницу
      </h1>
      <InlineError
        message="Произошла ошибка. Попробуйте открыть страницу ещё раз."
        onRetry={() => startTransition(retry)}
        retrying={retrying}
      />
      <Link
        href="/dashboard"
        className="inline-flex min-h-11 items-center rounded-sm text-primary underline underline-offset-4"
      >
        Вернуться к обзору
      </Link>
    </div>
  );
}
