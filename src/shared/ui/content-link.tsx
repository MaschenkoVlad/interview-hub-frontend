import type { ReactNode } from "react";

import { safeHttpsUrl } from "@/shared/lib/safe-url";

export function ContentLink({
  href,
  children,
}: {
  href?: string;
  children: ReactNode;
}) {
  const safeHref = href ? safeHttpsUrl(href) : undefined;
  if (!safeHref) return <span>{children}</span>;
  return (
    <a
      href={safeHref}
      target="_blank"
      rel="noopener noreferrer"
      className="break-words text-primary underline underline-offset-4"
    >
      {children}
      <span aria-hidden="true"> ↗</span>
      <span className="sr-only"> (внешняя ссылка, новая вкладка)</span>
    </a>
  );
}
