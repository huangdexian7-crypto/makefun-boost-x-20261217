// Boost make.fun's newest posts on X — deterministic entry manifest validator.
// Reads POSTS.json beside this file, checks it names 1-4 public X posts
// from one account, and writes the manifest to /output/entry.txt.

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";

type Manifest = { posts: string[] };

const POST_RE = /^https:\/\/(x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function loadManifest(): Manifest {
  const url = new URL("./POSTS.json", import.meta.url);
  const parsed: unknown = JSON.parse(readFileSync(url, "utf8"));
  if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
    throw new Error("POSTS.json must be an object with a posts array");
  }
  const posts = (parsed as { posts: unknown }).posts;
  if (!Array.isArray(posts) || posts.some((p) => typeof p !== "string")) {
    throw new Error("POSTS.json posts must be an array of strings");
  }
  return { posts: posts as string[] };
}

function validate(posts: string[]): string {
  if (posts.length < 1 || posts.length > 4) {
    throw new Error(`expected 1 to 4 posts, got ${posts.length}`);
  }
  const handles = new Set<string>();
  const ids = new Set<string>();
  for (const post of posts) {
    const match = POST_RE.exec(post);
    if (!match) throw new Error(`not an X post address: ${post}`);
    handles.add(match[2].toLowerCase());
    if (ids.has(match[3])) throw new Error(`duplicate post id: ${match[3]}`);
    ids.add(match[3]);
  }
  if (handles.size !== 1) {
    throw new Error(`posts must come from one X account, got ${[...handles].join(", ")}`);
  }
  return [...handles][0];
}

function main(): void {
  const { posts } = loadManifest();
  const handle = validate(posts);
  const lines = [
    `Boost make.fun's newest posts on X`,
    `account: @${handle}`,
    `posts: ${posts.length}`,
    ...posts.map((post, i) => `${i + 1}. ${post}`),
  ];
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(`${outDir}/entry.txt`, lines.join("\n") + "\n", "utf8");
  console.log(lines.join("\n"));
}

main();
