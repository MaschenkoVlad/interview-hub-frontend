import Link from "next/link";

import { Button } from "@/shared/ui/button";

export default function QuestionNotFound() {
  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">404</p>
      <h1 className="text-3xl font-semibold tracking-tight">
        Вопрос не найден
      </h1>
      <p className="text-muted-foreground">
        Проверьте адрес или выберите доступный вопрос в каталоге.
      </p>
      <Button asChild>
        <Link href="/tracks">Вернуться в каталог</Link>
      </Button>
    </div>
  );
}
