// Template studio: pick a template, fill in a form generated from it, copy Markdown.
import { escapeHtml as esc, inline, render } from "./md.js";
import { exportMarkdown, fileName, progress, tableRows } from "./parse.js";
import { clearDraft, lastTemplate, loadDraft, rememberTemplate, saveDraft } from "./drafts.js";

const $ = (id) => document.getElementById(id);
const state = { templates: [], current: null, values: {}, format: "rendered" };
let saveTimer;

/* ---------- theme ---------- */
function wireTheme() {
  const btn = $("theme");
  const sync = () => {
    const dark = document.documentElement.dataset.theme !== "light";
    btn.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    for (const meta of document.querySelectorAll('meta[name="theme-color"]')) meta.content = dark ? "#0d0c0b" : "#f4f2ec";
  };
  btn.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("launch-kit-theme", next);
    } catch {
      /* private mode: the choice lasts for this page only */
    }
    sync();
  });
  sync();
}

/* ---------- toast ---------- */
let toastTimer;
function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el.hidden = true), 2400);
}

/* ---------- template cards ---------- */
function renderCards() {
  $("cards").innerHTML = state.templates
    .map((t) => {
      const p = progress(t.model, loadDraft(t.id));
      const badge = p.done ? `<span class="badge" title="Draft saved in this browser">${p.done}/${p.total}</span>` : "";
      return `<div role="listitem"><button type="button" class="tcard" data-id="${esc(t.id)}" aria-pressed="${t.id === state.current?.id}">
        <span class="tcard-top"><span class="tcard-title">${esc(t.title)}</span>${badge}</span>
        <span class="tcard-desc">${esc(t.description)}</span>
      </button></div>`;
    })
    .join("");
}

/* ---------- the form ---------- */
const uid = (id) => `f-${id.replace(/[^a-z0-9-]/gi, "_")}`;
const val = (id) => (typeof state.values[id] === "string" ? state.values[id] : "");
const attr = (s) => esc(String(s ?? ""));

function fieldHtml(it) {
  switch (it.kind) {
    case "text": {
      const long = /change|goals|factors|affected|mitigation|risk|posture|signal|expect|claim|notes?|validity|steps|bullets/i.test(it.label);
      const control = long
        ? `<textarea id="${uid(it.id)}" data-key="${attr(it.id)}" rows="2" placeholder="${attr(it.hint)}">${esc(val(it.id))}</textarea>`
        : `<input id="${uid(it.id)}" data-key="${attr(it.id)}" type="text" value="${attr(val(it.id))}" placeholder="${attr(it.hint)}">`;
      return `<div class="frow"><label for="${uid(it.id)}">${esc(it.label)}</label>${control}</div>`;
    }
    case "choice": {
      const opts = it.options.map((o) => `<option${val(it.id) === o ? " selected" : ""}>${esc(o)}</option>`).join("");
      return `<div class="frow"><label for="${uid(it.id)}">${esc(it.label)}</label><select id="${uid(it.id)}" data-key="${attr(it.id)}"><option value="">Not decided</option>${opts}</select></div>`;
    }
    case "inline": {
      const sentence = it.parts
        .map((p) => {
          if (typeof p === "string") return `<span>${esc(p.replace(/`/g, ""))}</span>`;
          const v = val(p.id);
          // A bare "__" is named by the words just before it, which are already on screen.
          const ph = p.token === "__" ? "…" : p.label;
          return `<input class="blank" data-key="${attr(p.id)}" type="text" value="${attr(v)}" placeholder="${attr(ph)}" aria-label="${attr(it.label ? `${it.label}: ${p.label}` : p.label)}" size="${Math.max(6, Math.min(28, (v || ph).length + 2))}">`;
        })
        .join("");
      return `<div class="frow">${it.label ? `<p class="label">${esc(it.label)}</p>` : ""}<p class="sentence">${sentence}</p></div>`;
    }
    case "check": {
      const on = state.values[it.id] === true;
      return `<div class="check${on ? " on" : ""}">
        <input type="checkbox" id="${uid(it.id)}" data-key="${attr(it.id)}"${on ? " checked" : ""}>
        <label for="${uid(it.id)}">${inline(it.text)}</label>
        <input type="text" class="note" data-key="${attr(`${it.id}:note`)}" value="${attr(val(`${it.id}:note`))}" placeholder="Answer, or “not applicable, because…”" aria-label="Note: ${attr(it.text.replace(/[*`]/g, ""))}">
      </div>`;
    }
    case "list":
      return `<div class="frow"><label for="${uid(it.id)}"><span class="sr">${esc(it.label)}, </span><span class="hint-inline">One per line</span></label><textarea id="${uid(it.id)}" data-key="${attr(it.id)}" rows="${Math.max(3, it.count + 1)}">${esc(val(it.id))}</textarea></div>`;
    case "prompt":
      return `<div class="frow"><label class="sr" for="${uid(it.id)}">${esc(it.label)}</label><textarea id="${uid(it.id)}" data-key="${attr(it.id)}" rows="3" placeholder="${attr(it.hint)}">${esc(val(it.id))}</textarea></div>`;
    case "table": {
      const rows = tableRows(it, state.values);
      const body = rows
        .map((row) => {
          const rowLabel = row.cells.find((c) => !c.edit)?.text;
          return `<tr>${row.cells
            .map((c, k) => {
              const key = `${it.id}:${row.index}:${k}`;
              if (!c.edit) return `<th scope="row">${inline(c.text)}</th>`;
              const name = `${it.head[k]}${rowLabel ? `, ${rowLabel.replace(/[*`]/g, "")}` : `, row ${row.index + 1}`}`;
              if (c.options) {
                return `<td><select data-key="${attr(key)}" aria-label="${attr(name)}"><option value="">—</option>${c.options.map((o) => `<option${val(key) === o ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></td>`;
              }
              return `<td><input type="text" data-key="${attr(key)}" value="${attr(val(key))}" aria-label="${attr(name)}"></td>`;
            })
            .join("")}</tr>`;
        })
        .join("");
      const add = it.addable ? `<button type="button" class="link add-row" data-add="${attr(it.id)}">+ Add a row</button>` : "";
      return `<div class="frow table-field"><div class="grid-wrap"><table class="grid"><thead><tr>${it.head.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div>${add}</div>`;
    }
    default:
      return "";
  }
}

function renderForm() {
  const t = state.current;
  let html = "";
  let open = false;
  const openGroup = (title) => {
    if (open) html += "</fieldset>";
    html += title ? `<fieldset class="group"><legend>${inline(title)}</legend>` : '<fieldset class="group" aria-label="Details">';
    open = true;
  };
  openGroup("");
  for (const it of t.model.items) {
    if (it.kind === "static") {
      if (it.display === "h2") openGroup(it.text);
      else if (it.display === "h3") html += `<h4 class="sub">${inline(it.text)}</h4>`;
      else if (it.display === "text") html += `<p class="note-text">${inline(it.text.trim())}</p>`;
      continue;
    }
    html += fieldHtml(it);
  }
  if (open) html += "</fieldset>";
  $("form").innerHTML = html;
  $("form-title").textContent = t.title;
  $("form-file").textContent = `templates/${t.file}`;
}

/* ---------- output ---------- */
function markdown() {
  return exportMarkdown(state.current.model, state.values);
}

function renderOutput() {
  const md = markdown();
  $("preview").innerHTML = render(md);
  $("source").textContent = md;
  const p = progress(state.current.model, state.values);
  $("meter-bar").style.width = `${p.total ? (100 * p.done) / p.total : 0}%`;
  $("clear").disabled = p.done === 0 && !Object.keys(state.values).length;
  return p;
}

function setStatus(text) {
  $("status").textContent = text;
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const ok = saveDraft(state.current.id, state.values);
    const p = progress(state.current.model, state.values);
    setStatus(`${p.done} of ${p.total} answered · ${ok ? "saved in this browser" : "this browser is not saving drafts"}`);
    const badge = document.querySelector(`.tcard[data-id="${CSS.escape(state.current.id)}"]`);
    if (badge) renderCards();
  }, 350);
}

/* ---------- selecting a template ---------- */
function select(id, { focus = false } = {}) {
  const t = state.templates.find((x) => x.id === id) ?? state.templates[0];
  state.current = t;
  state.values = loadDraft(t.id);
  rememberTemplate(t.id);
  if (location.hash.slice(1) !== t.id) history.replaceState(null, "", `#${t.id}`);
  document.title = `${t.title} · Launch template studio`;
  renderCards();
  renderForm();
  const p = renderOutput();
  setStatus(p.done ? `${p.done} of ${p.total} answered · draft restored from this browser` : `${p.total} fields · nothing filled in yet`);
  if (focus) $("form").querySelector("input, textarea, select")?.focus({ preventScroll: false });
}

/* ---------- wiring ---------- */
function wire() {
  $("cards").addEventListener("click", (e) => {
    const b = e.target.closest(".tcard");
    if (b && b.dataset.id !== state.current?.id) {
      select(b.dataset.id);
      if (matchMedia("(max-width: 980px)").matches) $("studio").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  });

  const onInput = (e) => {
    const el = e.target;
    const key = el.dataset?.key;
    if (!key) return;
    if (el.type === "checkbox") {
      state.values[key] = el.checked;
      el.closest(".check")?.classList.toggle("on", el.checked);
    } else state.values[key] = el.value;
    if (el.classList.contains("blank")) el.size = Math.max(6, Math.min(28, (el.value || el.placeholder).length + 2));
    renderOutput();
    scheduleSave();
  };
  $("form").addEventListener("input", onInput);
  $("form").addEventListener("change", (e) => e.target.type === "checkbox" || e.target.tagName === "SELECT" ? onInput(e) : null);
  $("form").addEventListener("submit", (e) => e.preventDefault());
  $("form").addEventListener("click", (e) => {
    const add = e.target.closest("[data-add]");
    if (!add) return;
    const key = `${add.dataset.add}:extra`;
    state.values[key] = (Number(state.values[key]) || 0) + 1;
    renderForm();
    renderOutput();
    scheduleSave();
    const table = $("form").querySelector(`[data-add="${CSS.escape(add.dataset.add)}"]`)?.previousElementSibling;
    table?.querySelector("tbody tr:last-child input, tbody tr:last-child select")?.focus();
  });

  $("clear").addEventListener("click", () => {
    if (!confirm(`Clear your answers for “${state.current.title}”? This cannot be undone.`)) return;
    clearDraft(state.current.id);
    state.values = {};
    renderForm();
    renderOutput();
    renderCards();
    setStatus("Draft cleared");
  });

  document.querySelectorAll("[data-format]").forEach((b) =>
    b.addEventListener("click", () => {
      state.format = b.dataset.format;
      document.querySelectorAll("[data-format]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      $("preview").hidden = state.format !== "rendered";
      $("source").hidden = state.format !== "markdown";
    }),
  );

  document.querySelectorAll("[data-view]").forEach((b) =>
    b.addEventListener("click", () => {
      $("studio").dataset.view = b.dataset.view;
      document.querySelectorAll("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    }),
  );

  $("copy").addEventListener("click", async () => {
    const md = markdown();
    try {
      await navigator.clipboard.writeText(md);
      toast("Copied as Markdown");
    } catch {
      const ta = Object.assign(document.createElement("textarea"), { value: md });
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.append(ta);
      ta.select();
      const ok = document.execCommand?.("copy");
      ta.remove();
      toast(ok ? "Copied as Markdown" : "Copy failed: switch to Markdown and select the text");
    }
  });

  $("download").addEventListener("click", () => {
    const name = fileName(state.current.model);
    const url = URL.createObjectURL(new Blob([markdown()], { type: "text/markdown;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast(`Downloaded ${name}`);
  });

  document.querySelectorAll("[data-open]").forEach((b) => b.addEventListener("click", () => $(b.dataset.open).showModal()));
  document.querySelectorAll("dialog").forEach((d) => d.addEventListener("click", (e) => e.target === d && d.close()));

  addEventListener("hashchange", () => {
    const id = location.hash.slice(1);
    if (id && id !== state.current?.id && state.templates.some((t) => t.id === id)) select(id);
  });
}

async function init() {
  wireTheme();
  wire();
  try {
    const res = await fetch("templates.json");
    if (!res.ok) throw new Error(String(res.status));
    state.templates = (await res.json()).templates;
  } catch {
    $("form-title").textContent = "Templates could not be loaded";
    setStatus("Reload the page to try again.");
    return;
  }
  const fromHash = location.hash.slice(1);
  const start = state.templates.some((t) => t.id === fromHash) ? fromHash : lastTemplate() ?? state.templates[0].id;
  select(start);
}

init();
