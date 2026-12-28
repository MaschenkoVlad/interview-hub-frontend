import Link from "next/link";

import { getCatalog } from "@/entities/topic/catalog";
import { TopicList } from "@/entities/topic/topic-list";
import { createServerApiClient } from "@/shared/api/server-client";
import { RetryRequest } from "@/shared/ui/retry-request";

export async function TrackCatalog({ trackSlug }: { trackSlug?: string }) {
  let catalog;
  try {
    catalog = await getCatalog(createServerApiClient());
  } catch {
    return (
      <RetryRequest message="Не удалось загрузить каталог. Попробуйте ещё раз." />
    );
  }

  const selectedTrack = catalog.tracks.find(
    (track) => track.slug === trackSlug,
  );
  const topics = trackSlug
    ? catalog.topics.filter((topic) =>
        selectedTrack?.topicIds.includes(topic.id),
      )
    : catalog.topics;

  return (
    <div className="space-y-8">
      <section aria-labelledby="tracks-title" className="space-y-4">
        <h2 id="tracks-title" className="text-xl font-semibold">
          Направления
        </h2>
        <nav aria-label="Выбор направления">
          <ul className="flex flex-wrap gap-3">
            {[
              { href: "/tracks", title: "Все направления", active: !trackSlug },
              ...catalog.tracks.map((track) => ({
                href: `/tracks?${new URLSearchParams({ track: track.slug })}`,
                title: track.title,
                active: track.slug === trackSlug,
              })),
            ].map(({ href, title, active }) => (
              <li key={href} className="min-w-0">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className="inline-flex min-h-11 items-center rounded-md border bg-card px-4 py-2 break-words hover:bg-accent aria-[current=page]:bg-accent aria-[current=page]:font-semibold"
                >
                  {title}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {!catalog.tracks.length && (
          <p role="status" className="text-muted-foreground">
            Направлений пока нет.
          </p>
        )}
        {trackSlug && !selectedTrack && (
          <p role="status">
            Направление не найдено. Выберите одно из доступных или откройте все
            направления.
          </p>
        )}
      </section>
      <section aria-labelledby="topics-title" className="space-y-4">
        <h2 id="topics-title" className="text-xl font-semibold">
          {selectedTrack ? `Темы: ${selectedTrack.title}` : "Темы"}
        </h2>
        {topics.length ? (
          <TopicList topics={topics} />
        ) : (
          <p role="status" className="text-muted-foreground">
            Тем пока нет для выбранного направления.
          </p>
        )}
      </section>
    </div>
  );
}
