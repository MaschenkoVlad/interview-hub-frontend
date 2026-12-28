"use client";

import { useId, type ReactNode } from "react";

import { Button } from "@/shared/ui/button";

/** Recall aid only: reveal never records a review or implies mastery. */
export function AnswerReveal({
  children,
  revealed,
  onToggle,
  disabled = false,
}: {
  children: ReactNode;
  revealed: boolean;
  onToggle: () => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <section className="space-y-4" aria-label="Ответ">
      <p className="text-muted-foreground">
        Сначала попробуйте ответить самостоятельно, затем откройте объяснение.
      </p>
      <Button
        aria-expanded={revealed}
        aria-controls={id}
        onClick={onToggle}
        disabled={disabled}
      >
        {revealed ? "Скрыть ответ" : "Показать ответ"}
      </Button>
      <div id={id} hidden={!revealed}>
        {revealed ? children : null}
      </div>
    </section>
  );
}
