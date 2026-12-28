"use client";

import { useId, useRef, useState, type ReactNode } from "react";

/** Local accessible tabs; sections are prepared by the server, not parsed from headings. */
export function AnswerDepth({
  quick,
  standard,
  deepDive,
  disabled = false,
}: {
  quick: ReactNode;
  standard: ReactNode;
  deepDive?: ReactNode;
  disabled?: boolean;
}) {
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const id = useId();
  const sections = [
    { label: "Quick", content: quick },
    { label: "Standard", content: standard },
    ...(deepDive ? [{ label: "Deep Dive", content: deepDive }] : []),
  ];
  return (
    <div className="min-w-0 space-y-4">
      <h2 className="text-xl font-semibold">Разбор ответа</h2>
      <div
        role="tablist"
        aria-label="Глубина ответа"
        className="flex flex-wrap gap-2"
      >
        {sections.map((section, index) => (
          <button
            key={section.label}
            ref={(element) => {
              tabs.current[index] = element;
            }}
            type="button"
            disabled={disabled}
            role="tab"
            id={`${id}-tab-${index}`}
            aria-controls={`${id}-panel-${index}`}
            aria-selected={selected === index}
            tabIndex={selected === index ? 0 : -1}
            className="min-h-11 rounded-md border px-4 py-2 text-sm font-medium aria-selected:border-primary aria-selected:bg-primary aria-selected:text-primary-foreground"
            onClick={() => setSelected(index)}
            onKeyDown={(event) => {
              if (disabled) return;
              let next: number;
              if (event.key === "ArrowRight")
                next = (index + 1) % sections.length;
              else if (event.key === "ArrowLeft")
                next = (index + sections.length - 1) % sections.length;
              else if (event.key === "Home") next = 0;
              else if (event.key === "End") next = sections.length - 1;
              else return;
              event.preventDefault();
              setSelected(next);
              tabs.current[next]?.focus();
            }}
          >
            {section.label}
          </button>
        ))}
      </div>
      {sections.map((section, index) => (
        <div
          key={section.label}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          aria-labelledby={`${id}-tab-${index}`}
          tabIndex={0}
          hidden={selected !== index}
        >
          {selected === index ? section.content : null}
        </div>
      ))}
      {!deepDive && (
        <p className="text-sm text-muted-foreground">
          Углублённый разбор пока не добавлен. Доступны Quick и Standard.
        </p>
      )}
    </div>
  );
}
