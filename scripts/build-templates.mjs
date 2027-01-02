#!/usr/bin/env node
// Parses templates/*.md into site/templates.json for the template studio.
// Usage: node scripts/build-templates.mjs [out-file]
// No dependencies. Netlify runs this on every deploy; the JSON is not committed.
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { plainText } from "../site/md.js";
import { exportMarkdown, fieldsOf, parseTemplate } from "../site/parse.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

/** The README's "What's inside" table: template file → one-line use. */
export function readDescriptions(readme) {
  const out = new Map();
  for (const line of readme.split(/\r?\n/)) {
    const m = line.match(/^\|\s*\[`?templates\/([^`\]]+\.md)`?\]\([^)]*\)\s*\|\s*(.*?)\s*\|\s*$/);
    if (m) out.set(m[1], plainText(m[2]));
  }
  return out;
}

/** Build the catalogue. Throws if a template does not survive a round trip. */
export function buildCatalogue(root = ROOT) {
  const descriptions = readDescriptions(readFileSync(join(root, "README.md"), "utf8"));
  const files = readdirSync(join(root, "templates")).filter((f) => f.endsWith(".md"));
  const order = [...descriptions.keys()];
  files.sort((a, b) => (order.indexOf(a) + 1 || 999) - (order.indexOf(b) + 1 || 999) || a.localeCompare(b));
  return files.map((file) => {
    const source = readFileSync(join(root, "templates", file), "utf8");
    const id = file.replace(/\.md$/, "");
    const model = parseTemplate(source, id);
    if (exportMarkdown(model, {}) !== source) throw new Error(`templates/${file}: an empty export does not match the template`);
    if (!fieldsOf(model).length) throw new Error(`templates/${file}: no fillable fields found`);
    return { id, file, title: model.title || id, description: descriptions.get(file) ?? "", model };
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = resolve(process.argv[2] ?? join(ROOT, "site", "templates.json"));
  const catalogue = buildCatalogue();
  writeFileSync(out, JSON.stringify({ templates: catalogue }) + "\n");
  console.log(`Wrote ${catalogue.length} templates (${catalogue.reduce((n, t) => n + fieldsOf(t.model).length, 0)} fields) to ${out}`);
}
