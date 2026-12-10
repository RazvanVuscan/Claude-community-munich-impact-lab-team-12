#!/usr/bin/env node
/*
 * Fails when a git-tracked file exceeds the 20,000-byte (about 5,000-token) limit
 * from AGENTS.md, "File Size and Modularity".
 *
 * Skipped: lockfiles, binaries (fonts, images, icons, anything with a NUL byte),
 * and paths listed in `.token-budget-ignore` at the repository root or in
 * `.git/info/token-budget-ignore` for one clone. Each line there is a path or glob
 * relative to the repository root; `#` starts a comment. `*` matches within one
 * folder, `**` across folders, a trailing `/` means everything below a folder,
 * and a pattern without `/` matches the file name anywhere. Only the owner adds
 * exemptions; split the file instead.
 */
import { execFileSync } from "node:child_process";
import { existsSync, openSync, readFileSync, readSync, closeSync, statSync } from "node:fs";
import path from "node:path";

const LIMIT_BYTES = 20_000;

const LOCKFILES = new Set([
  "package-lock.json",
  "npm-shrinkwrap.json",
  "yarn.lock",
  "pnpm-lock.yaml",
  "bun.lockb",
  "bun.lock",
]);

const BINARY_EXTENSIONS = new Set(
  "woff woff2 ttf otf eot ico png jpg jpeg gif webp avif bmp tif tiff svgz pdf zip gz mp3 mp4 webm wav mov".split(" "),
);

function git(args, cwd) {
  return execFileSync("git", args, { cwd, encoding: "utf8" });
}

/** Turns one ignore-file pattern into a test on a repository-relative path. */
function toMatcher(pattern) {
  let source = pattern.replace(/^\//, "");
  const folder = source.endsWith("/");
  if (folder) source += "**";
  const anywhere = !source.includes("/");
  const regex = source
    .split(/(\*\*\/?|\*|\?)/)
    .map((part) => {
      if (part === "**/") return "(?:.*/)?";
      if (part === "**") return ".*";
      if (part === "*") return "[^/]*";
      if (part === "?") return "[^/]";
      return part.replace(/[.+^${}()|[\]\\]/g, "\\$&");
    })
    .join("");
  const compiled = new RegExp(`^${regex}$`);
  return (file) => compiled.test(file) || (anywhere && compiled.test(path.posix.basename(file)));
}

function readIgnoreList(file) {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .map((line) => line.replace(/#.*/, "").trim())
    .filter(Boolean)
    .map(toMatcher);
}

function looksBinary(absolute) {
  const extension = path.extname(absolute).slice(1).toLowerCase();
  if (BINARY_EXTENSIONS.has(extension)) return true;
  const buffer = Buffer.alloc(8000);
  const fd = openSync(absolute, "r");
  const read = readSync(fd, buffer, 0, buffer.length, 0);
  closeSync(fd);
  return buffer.subarray(0, read).includes(0);
}

const root = git(["rev-parse", "--show-toplevel"], process.cwd()).trim();
const ignored = [
  ...readIgnoreList(path.join(root, ".token-budget-ignore")),
  ...readIgnoreList(path.resolve(root, git(["rev-parse", "--git-path", "info/token-budget-ignore"], root).trim())),
];

const offenders = [];
for (const file of git(["ls-files", "-z"], root).split("\0").filter(Boolean)) {
  const absolute = path.join(root, file);
  if (!existsSync(absolute)) continue; // deleted in the working tree
  if (LOCKFILES.has(path.posix.basename(file))) continue;
  if (ignored.some((matches) => matches(file))) continue;
  const { size } = statSync(absolute);
  if (size <= LIMIT_BYTES || looksBinary(absolute)) continue;
  offenders.push({ file, size });
}

if (offenders.length === 0) {
  console.log(`check:size: every tracked file is within ${LIMIT_BYTES.toLocaleString("en")} bytes.`);
  process.exit(0);
}

console.error(`check:size: ${offenders.length} file(s) exceed ${LIMIT_BYTES.toLocaleString("en")} bytes:`);
for (const { file, size } of offenders.sort((a, b) => b.size - a.size)) {
  console.error(`  ${file}  ${size.toLocaleString("en")} bytes (~${Math.round(size / 4).toLocaleString("en")} tokens)`);
}
console.error(
  "Split each into smaller modules with one responsibility apiece (AGENTS.md, File Size and Modularity); " +
    "only the owner may list an exemption in .token-budget-ignore.",
);
process.exit(1);
