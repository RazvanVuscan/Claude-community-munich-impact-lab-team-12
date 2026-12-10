#!/usr/bin/env node
/*
 * Flags words that GLOSSARY.md lists under _Avoid_ when they appear in what a
 * person reads in the app or in the names we choose under web/src: JSX text,
 * string literals and template text, and declared identifiers (split on
 * camelCase, snake_case and kebab-case). Imports, directives, Tailwind class
 * strings and attributes that are never shown are skipped, and every glossary
 * term is removed before matching, so "sprint challenge" and "skill map" pass
 * while "sprint" and "skill" alone do not.
 *
 * The exemptions live in glossary-exemptions.mjs: phrases that are always fine,
 * words checked only in names and JSX text because seeded stories use them in
 * their everyday sense, narrow technical uses, and known violations with a TODO.
 * Run with --all to print exempted hits as well.
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { ALLOWED_PHRASES, ORDINARY, TECHNICAL, KNOWN, HIDDEN_ATTRIBUTES } from "./glossary-exemptions.mjs";

const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const glossary = readFileSync(path.join(web, "..", "GLOSSARY.md"), "utf8");
const showAll = process.argv.includes("--all");

/* ---------- Glossary ---------- */

// Longest first, so "sprint challenge" is blanked before "challenge" can split it.
const terms = [...[...glossary.matchAll(/^\*\*(.+?)\*\*:/gm)].map((m) => m[1].toLowerCase()), ...ALLOWED_PHRASES]
  .sort((a, b) => b.length - a.length);
const avoided = [...glossary.matchAll(/^_Avoid_:\s*(.+)$/gm)]
  .flatMap((m) => m[1].split(","))
  .map((word) => word.trim().toLowerCase())
  .filter(Boolean);

const phrase = (words) => words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "[\\s-]+");
// Hyphens count as part of a word, so "gap-4" and "self-assessment" never match "gap" or "assessment".
const bounded = (source, flags = "") => new RegExp(`(?<![\\w-])${source}(?![\\w-])`, flags);
const termPatterns = terms.map((term) => bounded(`${phrase(term)}s?`, "g"));
const avoidPatterns = [...new Set(avoided)].map((word) => ({ word, pattern: bounded(`${phrase(word)}(?:s|es)?`) }));

/** Avoided words in one piece of text, after the glossary terms are blanked out. */
function avoidedIn(text) {
  let rest = text.toLowerCase();
  for (const term of termPatterns) rest = rest.replace(term, (m) => " ".repeat(m.length));
  return avoidPatterns.filter(({ pattern }) => pattern.test(rest)).map((a) => a.word);
}

const splitIdentifier = (name) =>
  name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/[_$-]+/g, " ");

/* ---------- What counts as text and names ---------- */

// A whitespace-separated list where every token looks like a CSS utility class.
const CLASS_TOKEN = /^!?-?[a-z0-9]+(?:[-:/.[\]#%(),_'@&>*=]+[a-z0-9]*)*$/;
const CLASS_WORD = /[-:[]/;
function isClassList(text) {
  const tokens = text.trim().split(/\s+/).filter(Boolean);
  return tokens.length > 0 && tokens.every((t) => CLASS_TOKEN.test(t)) && tokens.some((t) => CLASS_WORD.test(t));
}

function isModuleSpecifier(node) {
  const parent = node.parent;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent) || ts.isExternalModuleReference(parent)) return true;
  if (ts.isCallExpression(parent) && (parent.expression.kind === ts.SyntaxKind.ImportKeyword || parent.expression.getText() === "require")) return true;
  return ts.isLiteralTypeNode(parent) && ts.isImportTypeNode(parent.parent);
}

function hiddenAttribute(node) {
  for (let up = node.parent; up && !ts.isSourceFile(up); up = up.parent) {
    if (ts.isJsxAttribute(up)) {
      const name = up.name.getText();
      return HIDDEN_ATTRIBUTES.has(name) || name.startsWith("data-") || /class/i.test(name);
    }
    if (ts.isJsxElement(up) || ts.isJsxSelfClosingElement(up) || ts.isBlock(up)) return false;
  }
  return false;
}

const DECLARATIONS = new Set([
  ts.SyntaxKind.VariableDeclaration, ts.SyntaxKind.FunctionDeclaration, ts.SyntaxKind.ClassDeclaration,
  ts.SyntaxKind.InterfaceDeclaration, ts.SyntaxKind.TypeAliasDeclaration, ts.SyntaxKind.EnumDeclaration,
  ts.SyntaxKind.EnumMember, ts.SyntaxKind.Parameter, ts.SyntaxKind.PropertySignature,
  ts.SyntaxKind.PropertyDeclaration, ts.SyntaxKind.MethodDeclaration, ts.SyntaxKind.MethodSignature,
  ts.SyntaxKind.BindingElement, ts.SyntaxKind.TypeParameter,
]);

function* piecesOf(source) {
  const visit = function* (node) {
    if (ts.isJsxText(node)) {
      yield { kind: "text", text: node.getText(), node };
    } else if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateLiteralToken(node)) {
      const text = node.text;
      const directive = ts.isExpressionStatement(node.parent) && /^use (client|server)$/.test(text);
      if (!directive && !isModuleSpecifier(node) && !hiddenAttribute(node) && !isClassList(text)) {
        yield { kind: "string", text, node };
      }
    } else if (ts.isIdentifier(node) && DECLARATIONS.has(node.parent.kind) && node.parent.name === node) {
      yield { kind: "name", text: splitIdentifier(node.text), node };
    }
    for (const child of node.getChildren(source)) yield* visit(child);
  };
  yield* visit(source);
}

/* ---------- Scan ---------- */

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(tsx?|jsx?|mjs)$/.test(entry.name) ? [full] : [];
  });
}

function exemption(file, word, piece) {
  if (piece.kind === "string" && ORDINARY[word]) return `ordinary sense in strings: ${ORDINARY[word]}`;
  const technical = TECHNICAL.find((e) => e.word === word && e.kinds.includes(piece.kind) && (!e.files || e.files.some((f) => file.startsWith(f))) && (!e.when || e.when.test(piece.text)));
  if (technical) return technical.why;
  const known = KNOWN.find((e) => e.word === word && e.file === file);
  return known && `TODO: ${known.todo}`;
}

const hits = [];
const seen = new Set(); // `{ userName }: { userName: string }` declares one name twice on one line
for (const absolute of sourceFiles(path.join(web, "src"))) {
  const file = path.relative(web, absolute).split(path.sep).join("/");
  const source = ts.createSourceFile(file, readFileSync(absolute, "utf8"), ts.ScriptTarget.Latest, true);
  for (const piece of piecesOf(source)) {
    for (const word of avoidedIn(piece.text)) {
      const { line } = source.getLineAndCharacterOfPosition(piece.node.getStart(source));
      const snippet = piece.text.replace(/\s+/g, " ").trim().slice(0, 80);
      const key = [file, line, word, piece.kind, snippet].join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      hits.push({ file, line: line + 1, word, kind: piece.kind, snippet, exempt: exemption(file, word, piece) });
    }
  }
}

const failures = hits.filter((h) => !h.exempt);
for (const h of showAll ? hits : failures) {
  const note = h.exempt ? `  (exempt: ${h.exempt})` : "";
  console[h.exempt ? "log" : "error"](`${h.file}:${h.line}  "${h.word}" in ${h.kind}: ${h.snippet}${note}`);
}

if (failures.length) {
  console.error(
    `\ncheck:glossary: ${failures.length} avoided word(s) found. Use the GLOSSARY.md term instead; ` +
      "if a hit is technical vocabulary, add a narrow entry to scripts/glossary-exemptions.mjs with the reason.",
  );
  process.exit(1);
}
const known = hits.filter((h) => h.exempt?.startsWith("TODO")).length;
console.log(`check:glossary: no avoided words in web/src${known ? ` (${known} known hit(s) exempted with a TODO)` : ""}.`);
