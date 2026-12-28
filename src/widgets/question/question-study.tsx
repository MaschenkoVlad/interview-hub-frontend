"use client";

import { useState, type ReactNode } from "react";

import type { GradeReviewResult } from "@/entities/review/api";
import { AnswerDepth } from "@/features/answer-depth/answer-depth";
import { AnswerReveal } from "@/features/answer-reveal/answer-reveal";
import { ReviewQuestion } from "@/features/review-question/review-question";
import { useReviewQuestion } from "@/features/review-question/use-review-question";

/** Compose sibling features; hide/reveal never discards a grading intent. */
export function QuestionStudy({
  questionId,
  quick,
  standard,
  deepDive,
  onGraded,
  onPendingChange,
}: {
  questionId: string;
  quick: ReactNode;
  standard: ReactNode;
  deepDive?: ReactNode;
  onGraded?: (result: GradeReviewResult) => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const review = useReviewQuestion({ questionId, onGraded, onPendingChange });
  return (
    <div className="space-y-6">
      <AnswerReveal
        revealed={revealed}
        onToggle={() => setRevealed(!revealed)}
        disabled={review.isPending}
      >
        <AnswerDepth
          quick={quick}
          standard={standard}
          deepDive={deepDive}
          disabled={review.isPending}
        />
      </AnswerReveal>
      {revealed && <ReviewQuestion review={review} />}
    </div>
  );
}
