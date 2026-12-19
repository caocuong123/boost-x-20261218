// Boost X entry: validates the list of published X post URLs and
// writes a normalized copy to the output directory chosen by the runner.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const postsPath = join(here, "POSTS.json");

// The grader mounts this repo read-only and points MAKEFUN_OUTPUT_DIR at
// a writable directory, so output must never default into the repo.
// Priority: explicit argv directory, then the environment, then ./out.
const outputDir = resolve(
  process.argv[2] ?? process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "out"),
);

function fail(message: string): never {
  console.error(`Invalid entry: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(postsPath, "utf8");
} catch {
  fail("POSTS.json is missing next to main.ts");
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch {
  fail("POSTS.json is not valid JSON");
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) fail("POSTS.json must contain a posts array");
if (posts.length < 1 || posts.length > 4) {
  fail(`expected 1 to 4 posts, found ${posts.length}`);
}

const statusPattern =
  /^https:\/\/(x\.com|twitter\.com)\/[A-Za-z0-9_]+\/status\/\d+$/;
const seen = new Set<string>();
const normalized: string[] = [];

for (const entry of posts) {
  if (typeof entry !== "string") fail("every post must be a URL string");
  const url = entry.trim().replace(/\/+$/, "");
  if (!statusPattern.test(url)) fail(`not an X status URL: ${entry}`);
  if (seen.has(url)) fail(`duplicate post URL: ${url}`);
  seen.add(url);
  normalized.push(url);
}

mkdirSync(outputDir, { recursive: true });
const outputPath = join(outputDir, "POSTS.json");
writeFileSync(
  outputPath,
  JSON.stringify({ posts: normalized }, null, 2) + "\n",
  "utf8",
);

console.log(`Done: ${normalized.length} validated post(s) written to ${outputPath}`);
