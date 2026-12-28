import type { Metadata } from "next";
import type { SearchParams } from "@/features/filter-questions/query";
import { TopicCatalog } from "@/widgets/catalog/topic-catalog";

export const metadata: Metadata = { title: "Тема" };
export const dynamic = "force-dynamic";

export default async function TopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, filters] = await Promise.all([params, searchParams]);
  return <TopicCatalog slug={slug} searchParams={filters} />;
}
