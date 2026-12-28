import type { Metadata } from "next";

import { ReviewSession } from "@/widgets/review/review-session";

export const metadata: Metadata = { title: "Повторение" };

export default function ReviewPage() {
  return <ReviewSession />;
}
