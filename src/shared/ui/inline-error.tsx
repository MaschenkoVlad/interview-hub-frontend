"use client";

import { Button } from "./button";

/** Persistent, announced feedback; callers retain their data and own retries. */
export function InlineError({
  message,
  onRetry,
  retrying = false,
}: {
  message: string;
  onRetry: () => void;
  retrying?: boolean;
}) {
  return (
    <div role="alert" className="space-y-4 rounded-xl border bg-card p-6">
      <p className="leading-relaxed">{message}</p>
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        disabled={retrying}
      >
        {retrying ? "Повторяем…" : "Повторить попытку"}
      </Button>
    </div>
  );
}
