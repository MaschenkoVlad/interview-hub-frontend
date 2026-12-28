import { Skeleton } from "@/shared/ui/skeleton";

export default function Loading() {
  return (
    <div role="status" aria-label="Загрузка страницы" className="space-y-6">
      <p className="text-sm text-muted-foreground">Загрузка страницы…</p>
      <Skeleton className="h-10 w-2/3" />
      <div className="space-y-4 rounded-xl border bg-card p-6">
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
      </div>
    </div>
  );
}
