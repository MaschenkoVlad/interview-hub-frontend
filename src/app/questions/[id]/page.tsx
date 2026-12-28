import type { Metadata } from "next";
import { QuestionReader } from "@/widgets/question/question-reader";

export const metadata: Metadata = { title: "Вопрос" };
export const dynamic = "force-dynamic";

export default async function QuestionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <QuestionReader questionId={id} />;
}
