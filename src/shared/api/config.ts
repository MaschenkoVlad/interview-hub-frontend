/** API variables are origins; the generated paths already include /api/v1. */
export function validateApiOrigin(value: string | undefined, variable: string) {
  let url: URL;
  try {
    if (!value || value !== value.trim()) throw new Error();
    url = new URL(value);
    if (
      !["http:", "https:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash ||
      value.includes("?") ||
      value.includes("#")
    ) {
      throw new Error();
    }
  } catch {
    // Do not echo configuration values: a misconfigured URL may contain secrets.
    throw new Error(
      `${variable} must be an absolute HTTP(S) origin without credentials, path, query, or fragment.`,
    );
  }
  return url.origin;
}
