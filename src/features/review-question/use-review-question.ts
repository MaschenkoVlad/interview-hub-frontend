"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import {
  gradeReview,
  type DueReviewQueue,
  type GradeReviewInput,
  type GradeReviewResult,
  type ReviewRating,
} from "@/entities/review/api";
import { createBrowserApiClient } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";

/** One mounted question/action. Retries reuse the immutable intent, even after 409.
 * No optimistic history or offline outbox. See docs/architecture.md, F-06.
 */
export function useReviewQuestion({
  questionId,
  onGraded,
  onPendingChange,
}: {
  questionId: string;
  onGraded?: (result: GradeReviewResult) => void;
  onPendingChange?: (pending: boolean) => void;
}) {
  const client = useQueryClient();
  const intent = useRef<GradeReviewInput | null>(null);
  const inFlight = useRef(false);
  const confirmed = useRef(false);
  const [selectedRating, setSelectedRating] = useState<ReviewRating | null>(
    null,
  );
  const mutation = useMutation({
    mutationFn: (input: GradeReviewInput) =>
      gradeReview(createBrowserApiClient(), input),
    retry: false,
    // Surface offline failure explicitly; never silently queue a grading action.
    networkMode: "always",
    onSuccess: async (result) => {
      confirmed.current = true;
      // Prevent an older in-flight read from restoring the just-confirmed card.
      await client.cancelQueries({ queryKey: queryKeys.due });
      client.setQueryData<DueReviewQueue>(queryKeys.due, (queue) =>
        queue
          ? {
              items: queue.items.filter(
                (item) => item.question.id !== questionId,
              ),
            }
          : undefined,
      );
      // Refetch failures cannot turn a confirmed write into a failed write.
      void client.invalidateQueries({ queryKey: queryKeys.due });
      void client.invalidateQueries({ queryKey: queryKeys.statistics });
      void client.invalidateQueries({
        queryKey: queryKeys.question(questionId),
      });
      onGraded?.(result);
    },
  });

  async function submit(rating?: ReviewRating) {
    if (inFlight.current || confirmed.current) return;
    if (!intent.current) {
      if (!rating) return;
      intent.current = { questionId, rating, requestId: crypto.randomUUID() };
      setSelectedRating(rating);
    } else if (rating) {
      // A failed action must be resolved with its original payload, not replaced.
      return;
    }
    inFlight.current = true;
    onPendingChange?.(true);
    try {
      await mutation.mutateAsync(intent.current);
    } catch {
      // useMutation retains the error; the UI offers an explicit same-action retry.
    } finally {
      inFlight.current = false;
      onPendingChange?.(false);
    }
  }

  return { ...mutation, selectedRating, submit };
}
