// Drafts live in localStorage, one per template. Storage can be missing,
// full or blocked (private modes), so every access is wrapped: the studio
// keeps working, it just forgets on reload.
const PREFIX = "launch-kit:draft:";
const LAST = "launch-kit:last";

const store = (storage) => {
  try {
    return storage ?? globalThis.localStorage ?? null;
  } catch {
    return null;
  }
};

/** Answers saved for a template, or {} when there are none or storage fails. */
export function loadDraft(id, storage) {
  try {
    const raw = store(storage)?.getItem(PREFIX + id);
    if (!raw) return {};
    const data = JSON.parse(raw);
    return data && typeof data === "object" && data.values && typeof data.values === "object" ? data.values : {};
  } catch {
    return {};
  }
}

/** Save answers. Returns false when they could not be saved. Empty answers remove the draft. */
export function saveDraft(id, values, storage, now = Date.now()) {
  try {
    const s = store(storage);
    if (!s) return false;
    const kept = Object.fromEntries(Object.entries(values).filter(([, v]) => v === true || (typeof v === "string" && v !== "") || (typeof v === "number" && v > 0)));
    if (!Object.keys(kept).length) s.removeItem(PREFIX + id);
    else s.setItem(PREFIX + id, JSON.stringify({ savedAt: now, values: kept }));
    return true;
  } catch {
    return false;
  }
}

export function clearDraft(id, storage) {
  try {
    store(storage)?.removeItem(PREFIX + id);
    return true;
  } catch {
    return false;
  }
}

export function lastTemplate(storage) {
  try {
    return store(storage)?.getItem(LAST) ?? null;
  } catch {
    return null;
  }
}

export function rememberTemplate(id, storage) {
  try {
    store(storage)?.setItem(LAST, id);
  } catch {
    /* not remembered; fine */
  }
}
