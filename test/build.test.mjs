import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildCatalogue, readDescriptions } from "../scripts/build-templates.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const files = readdirSync(join(ROOT, "templates")).filter((f) => f.endsWith(".md"));
const readme = readFileSync(join(ROOT, "README.md"), "utf8");

test("every template is in the catalogue, in README order, with a description", () => {
  const cat = buildCatalogue(ROOT);
  assert.deepEqual(cat.map((t) => t.file).sort(), [...files].sort());
  assert.deepEqual(cat.map((t) => t.file), [...readDescriptions(readme).keys()].filter((f) => files.includes(f)));
  for (const t of cat) assert.ok(t.description.length > 10, `${t.file} has a README description`);
});

test("every template is listed in the README", () => {
  const listed = readDescriptions(readme);
  for (const f of files) assert.ok(listed.has(f), `README "What's inside" lists templates/${f}`);
  for (const f of listed.keys()) assert.ok(files.includes(f), `README lists templates/${f}, which exists`);
});

test("the page loads only local files", () => {
  const html = readFileSync(join(ROOT, "site", "index.html"), "utf8");
  for (const [, ref] of html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)) {
    if (ref.startsWith("data:")) continue;
    assert.ok(!/^(https?:)?\/\//.test(ref), `index.html loads ${ref}`);
    if (ref !== "templates.json") assert.ok(existsSync(join(ROOT, "site", ref)), `site/${ref} exists`);
  }
});
