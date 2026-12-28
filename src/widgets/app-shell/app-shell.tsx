import Link from "next/link";
import type { ReactNode } from "react";

import { AppNavigation, Breadcrumbs } from "./navigation";

/** Shared server layout; only pathname-aware navigation owns client state. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto min-h-dvh max-w-7xl lg:grid lg:grid-cols-[15rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
      <header className="flex min-h-20 flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b px-4 py-3 sm:px-6 lg:col-span-2">
        <Link
          href="/dashboard"
          className="inline-flex min-h-11 items-center rounded-md text-xl font-semibold tracking-tight text-primary"
        >
          Interview Hub
        </Link>
        <p className="text-sm text-muted-foreground">
          Подготовка к техническим интервью
        </p>
      </header>
      <AppNavigation />
      <div className="min-w-0 px-4 py-6 sm:px-8 lg:py-8">
        <div className="mx-auto max-w-[75ch]">
          <Breadcrumbs />
          <main id="main-content" tabIndex={-1} className="mt-6 rounded-md">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
