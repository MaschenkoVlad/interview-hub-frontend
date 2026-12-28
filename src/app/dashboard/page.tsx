import type { Metadata } from "next";
import { StatisticsOverview } from "@/widgets/statistics/statistics-overview";

export const metadata: Metadata = { title: "Обзор" };

export default function DashboardPage() {
  return <StatisticsOverview view="dashboard" />;
}
