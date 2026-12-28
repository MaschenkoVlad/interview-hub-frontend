"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { InlineError } from "./inline-error";

/** Refresh server data in place, retaining the URL and the surrounding controls. */
export function RetryRequest({ message }: { message: string }) {
  const router = useRouter();
  const [retrying, startTransition] = useTransition();
  return (
    <InlineError
      message={message}
      retrying={retrying}
      onRetry={() => startTransition(() => router.refresh())}
    />
  );
}
