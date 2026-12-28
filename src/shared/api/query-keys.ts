/** Shared cache identities for review writes and their dependent readers. */
export const queryKeys = {
  due: ["reviews", "due"] as const,
  statistics: ["statistics", "overview"] as const,
  question: (questionId: string) => ["questions", questionId] as const,
};
