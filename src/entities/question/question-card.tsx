import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";

import type { QuestionSummary } from "./catalog";
import { QuestionMetadata } from "./question-metadata";

export function QuestionCard({ question }: { question: QuestionSummary }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Link
            href={`/questions/${encodeURIComponent(question.id)}`}
            className="inline-flex min-h-11 items-center rounded-sm break-words underline underline-offset-4 hover:text-primary"
          >
            {question.title}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <QuestionMetadata question={question} />
      </CardContent>
    </Card>
  );
}
