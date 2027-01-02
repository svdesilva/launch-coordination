import { test } from "node:test";
import assert from "node:assert/strict";
import { clearDraft, lastTemplate, loadDraft, rememberTemplate, saveDraft } from "../site/drafts.js";

class MemoryStorage {
  constructor() { this.map = new Map(); }
  getItem(k) { return this.map.has(k) ? this.map.get(k) : null; }
  setItem(k, v) { this.map.set(k, String(v)); }
  removeItem(k) { this.map.delete(k); }
}
const broken = { getItem() { throw new Error("denied"); }, setItem() { throw new Error("quota"); }, removeItem() { throw new Error("denied"); } };

test("a draft survives a reload", () => {
  const s = new MemoryStorage();
  assert.equal(saveDraft("postmortem", { a: "x", b: true, c: "", d: false, "t:extra": 2 }, s), true);
  assert.deepEqual(loadDraft("postmortem", s), { a: "x", b: true, "t:extra": 2 });
  assert.deepEqual(loadDraft("raci-launch", s), {}, "drafts are per template");
});

test("saving nothing removes the draft, and clearing works", () => {
  const s = new MemoryStorage();
  saveDraft("p", { a: "x" }, s);
  saveDraft("p", { a: "" }, s);
  assert.equal(s.map.size, 0);
  saveDraft("p", { a: "x" }, s);
  clearDraft("p", s);
  assert.deepEqual(loadDraft("p", s), {});
});

test("broken or blocked storage never throws", () => {
  assert.deepEqual(loadDraft("p", broken), {});
  assert.equal(saveDraft("p", { a: "x" }, broken), false);
  assert.equal(clearDraft("p", broken), false);
  assert.equal(lastTemplate(broken), null);
  assert.doesNotThrow(() => rememberTemplate("p", broken));
});

test("corrupt drafts are ignored", () => {
  const s = new MemoryStorage();
  s.setItem("launch-kit:draft:p", "{not json");
  assert.deepEqual(loadDraft("p", s), {});
  s.setItem("launch-kit:draft:p", JSON.stringify({ values: "nope" }));
  assert.deepEqual(loadDraft("p", s), {});
});

test("the last template is remembered", () => {
  const s = new MemoryStorage();
  rememberTemplate("stakeholder-comms", s);
  assert.equal(lastTemplate(s), "stakeholder-comms");
});
