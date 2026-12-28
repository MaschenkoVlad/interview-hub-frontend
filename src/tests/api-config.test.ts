// @vitest-environment node
import { expect, test } from "vitest";

import { validateApiOrigin } from "@/shared/api/config";

test.each([
  ["http://127.0.0.1:8000/", "http://127.0.0.1:8000"],
  ["https://api.example", "https://api.example"],
  ["http://[::1]:8000", "http://[::1]:8000"],
])("accepts API origin %s", (value, origin) => {
  expect(validateApiOrigin(value, "TEST_ORIGIN")).toBe(origin);
});

test.each([
  undefined,
  "",
  "invalid",
  "/api/v1",
  "//api.example",
  "ftp://api.example",
  "javascript:alert(1)",
  "https://user:secret@api.example",
  "https://api.example/api/v1",
  "https://api.example?token=secret",
  "https://api.example#secret",
  "https://api.example?",
  "https://api.example#",
  " https://api.example ",
])("rejects invalid/missing configuration (%s) without echoing it", (value) => {
  expect(() => validateApiOrigin(value, "TEST_ORIGIN")).toThrow(
    "TEST_ORIGIN must be an absolute HTTP(S) origin without credentials, path, query, or fragment.",
  );
});
