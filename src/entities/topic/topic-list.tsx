import Link from "next/link";

import type { Topic } from "./catalog";

export function TopicList({ topics }: { topics: Topic[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {topics.map((topic) => (
        <li key={topic.id} className="min-w-0">
          <Link
            href={`/topics/${encodeURIComponent(topic.slug)}`}
            className="flex min-h-11 h-full items-center rounded-xl border bg-card p-4 font-medium break-words hover:bg-accent"
          >
            {topic.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
