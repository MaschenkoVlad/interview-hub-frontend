import {
  difficultyLabels,
  priorityLabels,
  type QuestionSummary,
} from "./catalog";

export function QuestionMetadata({ question }: { question: QuestionSummary }) {
  return (
    <dl className="flex flex-wrap gap-x-6 gap-y-3 text-sm">
      {question.difficulty && difficultyLabels[question.difficulty] && (
        <div>
          <dt className="text-muted-foreground">Сложность</dt>
          <dd>{difficultyLabels[question.difficulty]}</dd>
        </div>
      )}
      {question.priority && priorityLabels[question.priority] && (
        <div>
          <dt className="text-muted-foreground">Приоритет</dt>
          <dd>{priorityLabels[question.priority]}</dd>
        </div>
      )}
      {Number.isFinite(question.estimatedMinutes) &&
        question.estimatedMinutes > 0 && (
          <div>
            <dt className="text-muted-foreground">Время на вопрос</dt>
            <dd>{question.estimatedMinutes} мин.</dd>
          </div>
        )}
    </dl>
  );
}
