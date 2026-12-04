import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Only files Git tracks or would add: a link to an ignored local file works on
// one machine and is broken in every other clone.
const repositoryFiles = execFileSync(
  "git",
  ["ls-files", "-z", "--cached", "--others", "--exclude-standard"],
  { cwd: repositoryRoot, encoding: "utf8" },
)
  .split("\0")
  .filter((path) => path && existsSync(join(repositoryRoot, path)));

const linkTargets = new Set([""]);
for (const path of repositoryFiles) {
  for (let current = path; current !== "."; current = dirname(current)) linkTargets.add(current);
}

const files = repositoryFiles.filter((path) => path.endsWith(".md"));
const errors = [];

for (const file of files) {
  const source = await readFile(join(repositoryRoot, file), "utf8");
  for (const match of source.matchAll(/\[[^\]]*\]\(([^)]+)\)/g)) {
    const target = match[1].trim().replace(/^<|>$/g, "").split("#", 1)[0];
    if (!target || /^(?:https?:|mailto:)/.test(target)) continue;
    const targetPath = resolve(repositoryRoot, dirname(file), decodeURIComponent(target));
    if (!linkTargets.has(relative(repositoryRoot, targetPath))) {
      errors.push(`${file}: missing ${target}`);
    }
  }
}

if (errors.length > 0) {
  console.error(errors.join("\n"));
  process.exit(1);
}

console.log(`Validated local links across ${files.length} Markdown files.`);
