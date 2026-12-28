/** Format an API instant in the supplied profile zone, never the browser zone. */
export function formatProfileTime(instant: string, timeZone: string) {
  if (!/T.*(?:Z|[+-]\d{2}:\d{2})$/i.test(instant)) {
    throw new RangeError("Expected a timezone-aware timestamp");
  }
  return new Intl.DateTimeFormat("ru-RU", {
    timeZone,
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(instant));
}
