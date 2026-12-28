"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";

import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

const navigationItems = [
  { href: "/dashboard", label: "Обзор" },
  { href: "/tracks", label: "Каталог" },
  { href: "/review", label: "Повторение" },
  { href: "/statistics", label: "Статистика" },
  { href: "/settings", label: "Настройки" },
];

function catalogDetailLabel(pathname: string) {
  if (/^\/topics\/[^/]+$/.test(pathname)) return "Тема";
  if (/^\/questions\/[^/]+$/.test(pathname)) return "Вопрос";
  return undefined;
}

export function AppNavigation() {
  const pathname = usePathname();

  // A new pathname also closes the disclosure on browser back/forward.
  return <NavigationDisclosure key={pathname} pathname={pathname} />;
}

function NavigationDisclosure({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const catalogDetail = catalogDetailLabel(pathname);

  return (
    <div
      className="border-b p-4 lg:border-r lg:border-b-0 lg:p-6"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        aria-expanded={open}
        aria-controls="primary-navigation"
        onClick={() => setOpen(!open)}
        className="w-full justify-between lg:hidden"
      >
        Меню
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </Button>
      <nav
        id="primary-navigation"
        aria-label="Основная навигация"
        className={cn("mt-3 lg:mt-0 lg:block", !open && "hidden")}
      >
        <ul className="space-y-2">
          {navigationItems.map(({ href, label }) => {
            const isPage = pathname === href;
            const isCatalogSection =
              href === "/tracks" && Boolean(catalogDetail);

            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={
                    isPage ? "page" : isCatalogSection ? "location" : undefined
                  }
                  onNavigate={() => {
                    if (open) {
                      setOpen(false);
                      document.getElementById("main-content")?.focus();
                    }
                  }}
                  className={cn(
                    "flex min-h-11 items-center rounded-md border-l-4 border-transparent px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground",
                    (isPage || isCatalogSection) &&
                      "border-primary bg-accent font-semibold text-accent-foreground",
                  )}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const detailLabel = catalogDetailLabel(pathname);
  const currentLabel =
    navigationItems.find(({ href }) => href === pathname)?.label ??
    detailLabel ??
    "Страница не найдена";
  const ancestors = [
    ...(pathname === "/dashboard"
      ? []
      : [{ href: "/dashboard", label: "Обзор" }]),
    ...(detailLabel ? [{ href: "/tracks", label: "Каталог" }] : []),
  ];

  return (
    <nav aria-label="Хлебные крошки" className="text-sm text-muted-foreground">
      <ol className="flex flex-wrap items-center gap-x-2">
        {ancestors.map(({ href, label }) => (
          <li key={href} className="flex items-center gap-2">
            <Link
              href={href}
              className="inline-flex min-h-11 items-center rounded-sm underline underline-offset-4 hover:text-primary"
            >
              {label}
            </Link>
            <span aria-hidden="true">/</span>
          </li>
        ))}
        <li className="inline-flex min-h-11 items-center" aria-current="page">
          {currentLabel}
        </li>
      </ol>
    </nav>
  );
}
