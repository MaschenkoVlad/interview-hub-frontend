import type { Metadata } from "next";

import { StatisticsOverview } from "@/widgets/statistics/statistics-overview";

export const metadata: Metadata = { title: "Статистика" };

export default function StatisticsPage() {
  return <StatisticsOverview view="statistics" />;
}
