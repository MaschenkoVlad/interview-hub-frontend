import type { Metadata } from "next";

import { PagePlaceholder } from "@/shared/ui/page-placeholder";

export const metadata: Metadata = { title: "Настройки" };

export default function SettingsPage() {
  return (
    <PagePlaceholder
      title="Настройки"
      description="Настройки приложения пока недоступны. Здесь ещё нет параметров, которые можно изменить или сохранить."
    />
  );
}
