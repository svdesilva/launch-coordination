// Turns a Markdown template into a fillable model, and a model plus answers
// back into Markdown. Used at build time (scripts/build-templates.mjs) and in
// the browser. The model keeps every original line, so exporting with no
// answers reproduces the template byte for byte.
import { plainText, slugify } from "./md.js";

const LABEL_LINE = /^(\s*(?:[-*]\s+)?)(\*\*([^*]+?):\*\*)(.*?)(\s*)$/;
const PLAIN_LABEL = /^(\s*[-*]\s+)([A-Za-z][^*:[\]|`]*?):(\s*)$/;
const EMPTY_ITEM = /^\s*(?:[-*]|\d+[.)])\s*$/;
const TASK = /^(\s*[-*]\s+)\[( |x|X)\]\s+(.*?)\s*$/;
const TABLE_SEP = /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const PLACEHOLDER = /`<([^>`]+)>`|(?<![\w_])__(?![\w_])/g;
// "ship | hold | roll back" or "chosen / deferred / rejected": a fixed set of answers.
const OPTIONS = /^[a-z][a-z -]*?(\s*[|/]\s*[a-z][a-z -]*?)+$/;

export const splitRow = (line) => {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|") && !s.endsWith("\\|")) s = s.slice(0, -1);
  return s.split(/(?<!\\)\|/).map((c) => c.trim());
};
const options = (text) => {
  const t = text.trim();
  if (!OPTIONS.test(t)) return null;
  const parts = t.split(/\s*[|/]\s*/).map((p) => p.trim()).filter(Boolean);
  return parts.length >= 2 && parts.every((p) => p.split(" ").length <= 3) ? parts : null;
};
const hasPlaceholder = (s) => new RegExp(PLACEHOLDER.source).test(s);

/** Split a line into static text and placeholders (`<thing>` in backticks, or `__`). */
function segments(text, labelFor) {
  const out = [];
  let last = 0;
  for (const m of text.matchAll(PLACEHOLDER)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const before = text.slice(0, m.index);
    out.push({ token: m[0], hint: m[1] ? m[1].trim() : labelFor(before) });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
// For a bare "__", name it by the words just before it: "p95 latency above __".
const wordsBefore = (before) =>
  plainText(before.split(/[,;:(]|`<[^>]+>`|__/).pop() ?? "").replace(/^\W+|\W+$/g, "") || "value";

/**
 * Parse a template.
 * Returns { id, title, items } where each item covers one or more source
 * lines (item.raw) and is one of:
 *   static  { display: "h1" | "h2" | "h3" | "note" | "blank" | "text" }
 *   text    { id, label, hint, head, trail }          one answer on a labelled line
 *   choice  { id, label, options, head, trail }       one of a fixed set
 *   inline  { parts: [string | { id, label, token }] } blanks inside a sentence
 *   check   { id, text }                               a checklist line, plus an optional note (id + ":note")
 *   list    { id, label, ordered, count }              empty bullets: one answer per line
 *   prompt  { id, label, hint }                        a question paragraph the answer replaces
 *   table   { id, label, head, rows, addable }         empty cells to fill; rows may be added
 */
export function parseTemplate(source, id = "template") {
  const lines = String(source).split("\n");
  const items = [];
  const used = new Set();
  let section = "header";
  let title = "";
  const makeId = (label) => {
    const base = `${slugify(section) || "header"}.${slugify(label).slice(0, 48) || "field"}`;
    let out = base;
    for (let n = 2; used.has(out); n++) out = `${base}-${n}`;
    used.add(out);
    return out;
  };
  const inlineItem = (raw, text, prefix, label, trail = "") => {
    const parts = segments(text, wordsBefore).map((p) =>
      typeof p === "string" ? p : { ...p, id: makeId(`${label ? `${label} ` : ""}${p.hint}`), label: p.hint },
    );
    return { kind: "inline", raw, prefix, label, parts, trail };
  };

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];

    if (raw.trim() === "") { items.push({ kind: "static", display: "blank", raw }); i++; continue; }

    const h = raw.match(/^(#{1,6})\s+(.*?)\s*$/);
    if (h) {
      const level = h[1].length;
      if (level === 1 && !title) title = plainText(h[2]);
      if (level === 2) section = plainText(h[2]);
      items.push({ kind: "static", display: level === 1 ? "h1" : level === 2 ? "h2" : "h3", text: h[2], raw });
      i++;
      continue;
    }

    // Tables: header, separator, body rows.
    if (raw.includes("|") && i + 1 < lines.length && TABLE_SEP.test(lines[i + 1])) {
      const head = splitRow(raw);
      const rows = [];
      const all = [raw, lines[i + 1]];
      i += 2;
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        const cells = splitRow(lines[i]).slice(0, head.length);
        while (cells.length < head.length) cells.push("");
        rows.push({
          raw: lines[i],
          cells: cells.map((c) => {
            if (c === "") return { edit: true };
            const opts = options(c);
            return opts ? { edit: true, options: opts } : { text: c };
          }),
        });
        all.push(lines[i++]);
      }
      const tid = makeId(`table ${head.map(plainText).join(" ")}`);
      const template = rows.findIndex((r) => r.cells.every((c) => c.edit));
      items.push({
        kind: "table",
        id: tid,
        label: section,
        head: head.map(plainText),
        headRaw: all.slice(0, 2),
        rows,
        addable: template >= 0,
        templateRow: template,
        raw: all.join("\n"),
      });
      continue;
    }

    // A run of empty bullets: a list answer.
    if (EMPTY_ITEM.test(raw)) {
      const run = [];
      while (i < lines.length && EMPTY_ITEM.test(lines[i])) run.push(lines[i++]);
      const ordered = /^\s*\d/.test(run[0]);
      items.push({ kind: "list", id: makeId(`${section} list`), label: section, ordered, count: run.length, raw: run.join("\n") });
      continue;
    }

    const task = raw.match(TASK);
    if (task) {
      items.push({ kind: "check", id: makeId(task[3]), text: task[3], checked: task[2] !== " ", raw });
      i++;
      continue;
    }

    const lab = raw.match(LABEL_LINE);
    if (lab) {
      const label = plainText(lab[3]);
      const rest = lab[4].trim();
      if (hasPlaceholder(rest)) {
        items.push(inlineItem(raw, lab[4], lab[1] + lab[2], label, lab[5]));
      } else {
        const opts = options(rest);
        const base = { raw, label, head: lab[1] + lab[2], trail: lab[5] };
        items.push(opts ? { kind: "choice", id: makeId(label), options: opts, ...base } : { kind: "text", id: makeId(label), hint: rest, ...base });
      }
      i++;
      continue;
    }

    const plain = raw.match(PLAIN_LABEL);
    if (plain) {
      const label = plainText(plain[2]);
      items.push({ kind: "text", id: makeId(label), label, hint: "", head: `${plain[1]}${plain[2]}:`, trail: plain[3], raw });
      i++;
      continue;
    }

    if (hasPlaceholder(raw)) {
      items.push(inlineItem(raw, raw, "", ""));
      i++;
      continue;
    }

    // A question on its own is a prompt the answer replaces.
    if (/\?\s*$/.test(raw) && (i + 1 >= lines.length || lines[i + 1].trim() === "") && (i === 0 || lines[i - 1].trim() === "")) {
      items.push({ kind: "prompt", id: makeId(section), label: section, hint: raw.trim(), raw });
      i++;
      continue;
    }

    items.push({ kind: "static", display: "text", text: raw, raw });
    i++;
  }
  return { id, title, items };
}

/** Every answerable field in a model: { id, kind, label }. Table cells count once per table. */
export function fieldsOf(model) {
  const out = [];
  for (const it of model.items) {
    if (it.kind === "inline") for (const p of it.parts) typeof p !== "string" && out.push({ id: p.id, kind: "blank", label: p.label });
    else if (["text", "choice", "check", "list", "prompt", "table"].includes(it.kind) && answerable(it)) out.push({ id: it.id, kind: it.kind, label: it.label ?? it.text });
  }
  return out;
}

const filled = (v) => typeof v === "string" && v.trim() !== "";
const oneLine = (v) => String(v).replace(/\s*\n\s*/g, " ").trim();
const cell = (v) => oneLine(v).replace(/\|/g, "\\|");

/** Table answers: original rows, then any added ones. Cell keys are `${id}:${row}:${col}`. */
export function tableRows(item, values) {
  const extra = Math.max(0, Math.min(50, Number(values[`${item.id}:extra`]) || 0));
  const rows = item.rows.map((r, k) => ({ ...r, index: k, added: false }));
  const tpl = item.rows[item.templateRow];
  for (let e = 0; e < (item.addable ? extra : 0); e++) rows.push({ cells: tpl.cells.map((c) => ({ ...c })), index: item.rows.length + e, added: true, raw: "" });
  return rows;
}

/** Is this field answered? */
export function isAnswered(item, values) {
  switch (item.kind) {
    case "check": return values[item.id] === true || filled(values[`${item.id}:note`]);
    case "table": return Object.keys(values).some((k) => k.startsWith(`${item.id}:`) && !k.endsWith(":extra") && filled(values[k]));
    default: return filled(values[item.id]);
  }
}

/** A table with no empty cell and no row to add is reference text, not a question. */
function answerable(item) {
  return item.kind !== "table" || item.addable || item.rows.some((r) => r.cells.some((c) => c.edit));
}

/** Count answered fields, for progress. */
export function progress(model, values = {}) {
  let total = 0;
  let done = 0;
  for (const it of model.items) {
    if (it.kind === "inline") {
      for (const p of it.parts) if (typeof p !== "string") { total++; if (filled(values[p.id])) done++; }
    } else if (it.kind !== "static" && answerable(it)) {
      total++;
      if (isAnswered(it, values)) done++;
    }
  }
  return { done, total };
}

/** Markdown for a model with answers. Unanswered fields keep the template's text. */
export function exportMarkdown(model, values = {}) {
  const out = [];
  for (const it of model.items) {
    switch (it.kind) {
      case "text":
      case "choice": {
        const v = values[it.id];
        out.push(filled(v) ? `${it.head} ${oneLine(v)}${it.trail}` : it.raw);
        break;
      }
      case "inline": {
        if (!it.parts.some((p) => typeof p !== "string" && filled(values[p.id]))) { out.push(it.raw); break; }
        out.push(it.prefix + it.parts.map((p) => (typeof p === "string" ? p : filled(values[p.id]) ? oneLine(values[p.id]) : p.token)).join("") + (it.trail ?? ""));
        break;
      }
      case "check": {
        const on = values[it.id] === true;
        const note = values[`${it.id}:note`];
        if (!on && !filled(note)) { out.push(it.raw); break; }
        const line = it.raw.replace(/\[( |x|X)\]/, on ? "[x]" : "[ ]").replace(/\s+$/, "");
        out.push(filled(note) ? `${line} — ${oneLine(note)}` : line);
        break;
      }
      case "list": {
        const entries = filled(values[it.id]) ? values[it.id].split("\n").map((l) => l.trim().replace(/^([-*]|\d+[.)])\s+/, "")).filter(Boolean) : [];
        out.push(entries.length ? entries.map((e, k) => (it.ordered ? `${k + 1}. ${e}` : `- ${e}`)).join("\n") : it.raw);
        break;
      }
      case "prompt": {
        const v = values[it.id];
        out.push(filled(v) ? String(v).trim().replace(/\n{3,}/g, "\n\n") : it.raw);
        break;
      }
      case "table": {
        const lines = [...it.headRaw];
        for (const row of tableRows(it, values)) {
          const key = (c) => `${it.id}:${row.index}:${c}`;
          const answered = row.cells.some((c, k) => c.edit && filled(values[key(k)]));
          if (!row.added && !answered) { lines.push(row.raw); continue; }
          if (row.added && !answered) continue;
          lines.push(`| ${row.cells.map((c, k) => (c.edit ? (filled(values[key(k)]) ? cell(values[key(k)]) : c.options ? c.options.join(" / ") : "") : c.text)).join(" | ")} |`);
        }
        out.push(lines.join("\n"));
        break;
      }
      default:
        out.push(it.raw);
    }
  }
  return out.join("\n");
}

/** A file name for a download: "postmortem-2027-01-01.md". */
export function fileName(model, date = new Date()) {
  return `${model.id}-${date.toISOString().slice(0, 10)}.md`;
}
