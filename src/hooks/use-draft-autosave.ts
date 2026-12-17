import { useCallback, useEffect, useRef, useState } from "react";

// Keeps an in-progress draft in localStorage while the user types, so a closed
// tab, a reload or a crash doesn't lose their work. Browser-only: nothing is
// sent to the server until the user saves or publishes.

const PREFIX = "weg:draft:";
const VERSION = 1;

interface StoredDraft<T> {
  v: number;
  savedAt: string;
  data: T;
}

export const readDraft = <T,>(key: string): { data: T; savedAt: Date } | null => {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredDraft<T>;
    if (parsed?.v !== VERSION || parsed.data === undefined) return null;
    return { data: parsed.data, savedAt: new Date(parsed.savedAt) };
  } catch {
    return null;
  }
};

export const clearDraft = (key: string) => {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* storage unavailable */
  }
};

const writeDraft = <T,>(key: string, data: T): Date | null => {
  const savedAt = new Date();
  try {
    const record: StoredDraft<T> = { v: VERSION, savedAt: savedAt.toISOString(), data };
    localStorage.setItem(PREFIX + key, JSON.stringify(record));
    return savedAt;
  } catch {
    return null; // quota exceeded or private mode
  }
};

export type AutosaveStatus = "idle" | "pending" | "saved" | "error";

interface Options<T> {
  /** Pause saving, e.g. while the editor is closed or a draft is being restored. */
  enabled?: boolean;
  /** Milliseconds of quiet before saving. */
  delay?: number;
  /** Empty drafts are removed instead of saved. */
  isEmpty?: (value: T) => boolean;
}

export function useDraftAutosave<T>(key: string | null, value: T, options: Options<T> = {}) {
  const { enabled = true, delay = 800, isEmpty } = options;
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [savedAt, setSavedAt] = useState<Date | null>(null);

  const latest = useRef({ key, value, enabled, isEmpty, dirty: false });
  latest.current = { ...latest.current, key, value, enabled, isEmpty };

  const flush = useCallback(() => {
    const { key: k, value: v, enabled: on, isEmpty: empty, dirty } = latest.current;
    if (!k || !on || !dirty) return;
    latest.current.dirty = false;

    if (empty?.(v)) {
      clearDraft(k);
      setStatus("idle");
      setSavedAt(null);
      return;
    }

    const at = writeDraft(k, v);
    setStatus(at ? "saved" : "error");
    if (at) setSavedAt(at);
  }, []);

  // Skip the first run for a key: that's the value we loaded, not an edit.
  const skipNext = useRef(true);
  useEffect(() => {
    skipNext.current = true;
    setStatus("idle");
    setSavedAt(key ? readDraft(key)?.savedAt ?? null : null);
  }, [key]);

  const serialized = JSON.stringify(value);
  useEffect(() => {
    if (!key || !enabled) return;
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }

    latest.current.dirty = true;
    setStatus("pending");
    const timer = window.setTimeout(flush, delay);
    return () => window.clearTimeout(timer);
    // `serialized` stands in for `value` so new-but-equal objects don't resave.
  }, [serialized, key, enabled, delay, flush]);

  // Save immediately when the tab is hidden or closed, before the debounce fires.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHide);
      flush(); // editor unmounting
    };
  }, [flush]);

  const clear = useCallback(() => {
    const k = latest.current.key;
    latest.current.dirty = false;
    if (k) clearDraft(k);
    setStatus("idle");
    setSavedAt(null);
  }, []);

  return { status, savedAt, clear, flush };
}

/** localStorage key for a user's draft: a new post, or edits to an existing one. */
export const draftKey = (userId: string | undefined, postId?: string) =>
  `${userId || "anon"}:${postId ? `edit:${postId}` : "new"}`;
