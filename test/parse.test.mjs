import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { exportMarkdown, fieldsOf, fileName, parseTemplate, progress, splitRow } from "../site/parse.js";
import { parseBlocks } from "../site/md.js";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const templates = readdirSync(join(ROOT, "templates"))
  .filter((f) => f.endsWith(".md"))
  .map((f) => ({ file: f, source: readFileSync(join(ROOT, "templates", f), "utf8") }));
const model = (file) => {
  const t = templates.find((x) => x.file === file);
  return parseTemplate(t.source, file.replace(/\.md$/, ""));
};
const item = (m, id) => m.items.find((it) => it.id === id || it.parts?.some((p) => p.id === id));

/** Answer every field of a model with a recognisable value. */
function answerAll(m) {
  const values = {};
  let n = 0;
  for (const it of m.items) {
    if (it.kind === "inline") for (const p of it.parts) if (typeof p !== "string") values[p.id] = `blank${++n}`;
    if (it.kind === "text" || it.kind === "prompt") values[it.id] = `answer${++n}`;
    if (it.kind === "choice") values[it.id] = it.options[0];
    if (it.kind === "list") values[it.id] = `first${++n}\nsecond${n}`;
    if (it.kind === "check") { values[it.id] = true; values[`${it.id}:note`] = `note${++n}`; }
    if (it.kind === "table") it.rows.forEach((r, ri) => r.cells.forEach((c, ci) => c.edit && (values[`${it.id}:${ri}:${ci}`] = c.options ? c.options[0] : `cell${++n}`)));
  }
  return values;
}

test("there are templates to test", () => {
  assert.ok(templates.length >= 6);
});

for (const { file, source } of templates) {
  test(`${file}: an unfilled export is the template, byte for byte`, () => {
    const m = parseTemplate(source, file);
    assert.equal(exportMarkdown(m, {}), source);
    assert.equal(exportMarkdown(m, { "no.such-field": "ignored" }), source);
  });

  test(`${file}: it has fields, with unique ids`, () => {
    const m = parseTemplate(source, file);
    const ids = fieldsOf(m).map((f) => f.id);
    assert.ok(ids.length >= 5, `${file} has ${ids.length} fields`);
    assert.equal(new Set(ids).size, ids.length, "ids are unique");
    assert.ok(m.title.length > 0);
  });

  test(`${file}: every answer lands in the export, and the structure survives`, () => {
    const m = parseTemplate(source, file);
    const values = answerAll(m);
    const out = exportMarkdown(m, values);
    for (const [k, v] of Object.entries(values)) {
      if (typeof v !== "string") continue;
      for (const line of v.split("\n")) assert.ok(out.includes(line), `${k} (${line}) is in the export`);
    }
    const shape = (md) => parseBlocks(md).filter((b) => b.type === "heading" || b.type === "table").map((b) => (b.type === "table" ? `table:${b.head.length}:${b.rows.length}` : `h${b.level}:${b.text}`));
    assert.deepEqual(shape(out), shape(source), "headings and tables keep their shape");
    assert.equal(progress(m, values).done, progress(m, values).total);
    assert.equal(exportMarkdown(parseTemplate(out, file), {}), out, "an export is itself a valid template");
  });
}

test("labelled lines become text fields and keep Markdown hard breaks", () => {
  const m = model("postmortem.md");
  const it = item(m, "header.incident-title");
  assert.equal(it.kind, "text");
  assert.equal(it.label, "Incident title");
  const out = exportMarkdown(m, { "header.incident-title": "Search outage" });
  assert.ok(out.includes("**Incident title:** Search outage  \n"));
});

test("a fixed set of answers becomes a choice", () => {
  const m = model("experiment-brief.md");
  assert.deepEqual(item(m, "header.status").options, ["draft", "review", "approved", "shipped", "stopped"]);
  assert.deepEqual(item(model("ai-launch-readiness.md"), "header.decision").options, ["ship", "hold", "roll back"]);
  assert.equal(item(model("stakeholder-comms.md"), "bottom-line.customer-impact").kind, "text", "options with an aside stay free text");
});

test("placeholders in a sentence become blanks", () => {
  const m = model("experiment-brief.md");
  const hyp = m.items.find((it) => it.kind === "inline");
  assert.deepEqual(hyp.parts.filter((p) => typeof p !== "string").map((p) => p.label), ["change", "segment", "metric", "direction", "reasoning"]);
  const out = exportMarkdown(m, { "hypothesis.change": "shorten onboarding", "hypothesis.metric": "activation" });
  assert.ok(out.includes("If we shorten onboarding for `<segment>`, then activation will `<direction>` because `<reasoning>`."));
});

test("bare __ blanks are named by the words before them", () => {
  const m = model("ai-launch-readiness.md");
  const it = m.items.find((x) => x.kind === "inline" && x.label === "Automatic rollback triggers");
  const blanks = it.parts.filter((p) => typeof p !== "string");
  assert.deepEqual(blanks.map((p) => p.label), ["hard-failure rate above", "quality below baseline minus", "p95 latency above"]);
  const out = exportMarkdown(m, { [blanks[2].id]: "900" });
  assert.ok(out.includes("hard-failure rate above __, quality below baseline minus __, p95 latency above 900 ms  "));
});

test("checklist lines tick and take a note", () => {
  const m = model("ai-launch-readiness.md");
  const c = m.items.find((x) => x.kind === "check");
  const out = exportMarkdown(m, { [c.id]: true, [`${c.id}:note`]: "refund and email tools; support agents only" });
  assert.ok(out.includes(`- [x] ${c.text} — refund and email tools; support agents only`));
  const noteOnly = exportMarkdown(m, { [`${c.id}:note`]: "not applicable, because read only" });
  assert.ok(noteOnly.includes(`- [ ] ${c.text} — not applicable, because read only`));
});

test("empty bullets become a list answer, numbered when the template numbers them", () => {
  const m = model("stakeholder-comms.md");
  const list = m.items.find((x) => x.kind === "list" && x.ordered);
  const out = exportMarkdown(m, { [list.id]: "Ship to 10%\n\n- Brief support\n" });
  assert.ok(out.includes("## What we are doing\n\n1. Ship to 10%\n2. Brief support\n"));
});

test("a lone question is a prompt the answer replaces", () => {
  const m = model("customer-impact-onepager.md");
  const p = m.items.find((x) => x.kind === "prompt");
  assert.match(p.hint, /^What is happening/);
  const out = exportMarkdown(m, { [p.id]: "Exports fail for some workspaces; fix expected by 15:00 UTC." });
  assert.ok(out.includes("## In one sentence\n\nExports fail for some workspaces; fix expected by 15:00 UTC.\n"));
  assert.ok(!out.includes("What is happening"));
});

test("tables fill empty cells, escape pipes, keep labels and add rows", () => {
  const m = model("postmortem.md");
  const t = m.items.find((x) => x.kind === "table" && x.head[0] === "Time (UTC)");
  assert.equal(t.addable, true);
  const out = exportMarkdown(m, {
    [`${t.id}:0:0`]: "09:14",
    [`${t.id}:0:1`]: "Error rate | p95 up",
    [`${t.id}:extra`]: 2,
    [`${t.id}:1:1`]: "Rolled back",
  });
  assert.ok(out.includes("| 09:14 | Error rate \\| p95 up |  |\n|  | Rolled back |  |\n"));
  assert.equal(splitRow("| 09:14 | Error rate \\| p95 up |  |").length, 3);
  assert.ok(!out.includes("|  |  |  |"), "an added row left empty is dropped");

  const raci = model("raci-launch.md").items.find((x) => x.kind === "table");
  assert.equal(raci.addable, false);
  const filled = exportMarkdown(model("raci-launch.md"), { [`${raci.id}:1:1`]: "A/R" });
  assert.ok(filled.includes("| Feature flag / kill switch | A/R |  |  |  |  |  |  |"));
});

test("a table cell with a fixed set of answers is a choice, and keeps its options until answered", () => {
  const m = model("stakeholder-comms.md");
  const t = m.items.find((x) => x.kind === "table" && x.head.includes("Verdict"));
  assert.deepEqual(t.rows[0].cells[3].options, ["chosen", "deferred", "rejected"]);
  const out = exportMarkdown(m, { [`${t.id}:0:0`]: "Phased rollout" });
  assert.ok(out.includes("| Phased rollout |  |  | chosen / deferred / rejected |"));
});

test("progress counts answered fields", () => {
  const m = model("raci-launch.md");
  assert.deepEqual(progress(m, {}), { done: 0, total: fieldsOf(m).length });
  assert.equal(progress(m, { "header.launch-name": "  " }).done, 0, "whitespace is not an answer");
  assert.equal(progress(m, { "header.launch-name": "Search v2" }).done, 1);
});

test("download names carry the template and the date", () => {
  assert.equal(fileName(model("postmortem.md"), new Date("2027-01-01T12:00:00Z")), "postmortem-2027-01-01.md");
});
