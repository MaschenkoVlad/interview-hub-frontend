import type { Metadata } from "next";

import {
  singleParam,
  type SearchParams,
} from "@/features/filter-questions/query";
import { TrackCatalog } from "@/widgets/catalog/track-catalog";

export const metadata: Metadata = { title: "Каталог" };
export const dynamic = "force-dynamic";

export default async function TracksPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-semibold tracking-tight">Каталог</h1>
      <p className="text-muted-foreground">
        Выберите направление и тему для подготовки.
      </p>
      <TrackCatalog trackSlug={singleParam(params.track)} />
    </div>
  );
}
