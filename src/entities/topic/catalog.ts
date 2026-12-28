import type { Client } from "openapi-fetch";

import type { components, paths } from "@/shared/api/generated/openapi";

export type Topic = components["schemas"]["Topic"];

/** Catalog reads use generated DTOs; track membership comes only from the API. */
export async function getCatalog(api: Client<paths>) {
  const [tracks, topics] = await Promise.all([
    api.GET("/api/v1/tracks"),
    api.GET("/api/v1/topics"),
  ]);
  if (!tracks.data || !topics.data) throw new Error("Missing catalog response");
  return { tracks: tracks.data, topics: topics.data };
}

export async function getTopic(api: Client<paths>, slug: string) {
  const { data } = await api.GET("/api/v1/topics/{slug}", {
    params: { path: { slug } },
  });
  if (!data) throw new Error("Missing topic response");
  return data;
}
