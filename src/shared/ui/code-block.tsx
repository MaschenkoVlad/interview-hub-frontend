"use client";

import { useRef, useState, type ReactNode } from "react";

import { Button } from "./button";

/** Clipboard is the only action: snippets are never evaluated. */
export function CodeBlock({
  code,
  language,
  children,
}: {
  code: string;
  language: string;
  children: ReactNode;
}) {
  const pending = useRef(false);
  const [status, setStatus] = useState<"idle" | "pending" | "copied" | "error">(
    "idle",
  );

  async function copy() {
    if (pending.current) return;
    pending.current = true;
    setStatus("pending");
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("error");
    } finally {
      pending.current = false;
    }
  }

  return (
    <div className="my-4 min-w-0 overflow-hidden rounded-lg border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-3 py-2">
        <span className="text-sm text-muted-foreground">{language}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={copy}
          disabled={status === "pending"}
          aria-label={`Копировать код (${language})`}
        >
          {status === "pending" ? "Копирование…" : "Копировать"}
        </Button>
      </div>
      <pre
        tabIndex={0}
        role="region"
        aria-label={`Блок кода: ${language}`}
        className="overflow-x-auto p-4 font-mono text-sm leading-6"
      >
        <code>{children}</code>
      </pre>
      <p
        role="status"
        className={
          status === "copied" || status === "error"
            ? "px-3 pb-2 text-sm text-muted-foreground"
            : "sr-only"
        }
      >
        {status === "copied"
          ? "Код скопирован."
          : status === "error"
            ? "Не удалось скопировать. Выделите код вручную или повторите попытку."
            : ""}
      </p>
    </div>
  );
}
