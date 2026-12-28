import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { build } from "vite";

// Bundle the API entry even before a UI route consumes it, so this gate is not
// satisfied merely by unused code. Vite is already a dev dependency.
const privateMarker = "http://f02-private-origin.invalid:8000";
const publicOrigin = "https://f02-public-origin.example";
process.env.API_INTERNAL_URL = privateMarker;

const output = await build({
  configFile: false,
  envFile: false,
  logLevel: "error",
  resolve: {
    alias: { "@": fileURLToPath(new URL("../src", import.meta.url)) },
  },
  define: {
    "process.env.NEXT_PUBLIC_API_BASE_URL": JSON.stringify(publicOrigin),
  },
  plugins: [
    {
      name: "api-browser-boundary",
      resolveId(source) {
        if (source === "server-only") {
          throw new Error("Browser API imports a server-only module.");
        }
      },
      load(id) {
        if (id.includes("/src/tests/") || id.includes("/contracts/")) {
          throw new Error(
            "Browser API imports test fixtures or a schema snapshot.",
          );
        }
      },
    },
  ],
  build: {
    write: false,
    minify: true,
    lib: {
      entry: fileURLToPath(
        new URL("../src/shared/api/client.ts", import.meta.url),
      ),
      formats: ["es"],
    },
  },
});

function checkSource(source, name) {
  for (const forbidden of [
    "API_INTERNAL_URL",
    privateMarker,
    "MOCK_ONLY_F02",
  ]) {
    assert(!source.includes(forbidden), `${name} exposes ${forbidden}.`);
  }
}

const bundles = Array.isArray(output) ? output : [output];
let browserCode = "";
for (const bundle of bundles) {
  for (const item of bundle.output) {
    if (item.type === "chunk") browserCode += item.code;
  }
}
assert(
  browserCode.includes(publicOrigin),
  "Browser configuration was not bundled.",
);
checkSource(browserCode, "Browser API bundle");

if (process.argv.includes("--production")) {
  const root = new URL("../.next/static/", import.meta.url);
  const files = await readdir(root, { recursive: true });
  const scripts = files.filter((file) => /\.(?:js|map)$/.test(file));
  assert(
    scripts.length > 0,
    "Build the Next.js app before inspecting browser assets.",
  );
  for (const file of scripts) {
    checkSource(await readFile(new URL(file, root), "utf8"), file);
  }
  console.log(`Checked ${scripts.length} Next.js browser assets.`);
}

console.log(
  "Browser API bundle excludes server configuration and test fixtures.",
);
