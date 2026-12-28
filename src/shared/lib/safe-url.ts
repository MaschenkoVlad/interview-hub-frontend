/** Content links are absolute HTTPS only; images and relative URLs are not enabled. */
export function safeHttpsUrl(value: string): string | undefined {
  if (!/^https:\/\//i.test(value) || /[\s\u0000-\u001f\u007f\\]/u.test(value))
    return undefined;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      !url.hostname ||
      url.username ||
      url.password
    )
      return undefined;
    return url.href;
  } catch {
    return undefined;
  }
}
