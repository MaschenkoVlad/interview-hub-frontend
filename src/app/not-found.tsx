import type { Metadata } from "next";
import Link from "next/link";

import { Button } from "@/shared/ui/button";

export const metadata: Metadata = { title: "Страница не найдена" };

export default function NotFound() {
  return (
    <div className="space-y-6">
      <p className="text-sm font-medium text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Страница не найдена
      </h1>
      <p className="leading-relaxed text-muted-foreground">
        Такой страницы нет. Проверьте адрес или вернитесь к обзору.
      </p>
      <Button asChild>
        <Link href="/dashboard">Вернуться к обзору</Link>
      </Button>
    </div>
  );
}
