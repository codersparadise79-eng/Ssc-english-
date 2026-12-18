import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

/** Per-question record: total correct, total wrong, and whether the latest attempt was correct. */
export type QStat = { c: number; w: number; last: boolean };

export type TestRecord = {
  date: number;
  score: number;
  max: number;
  correct: number;
  wrong: number;
  skipped: number;
  seconds: number;
};

export type AppData = {
  stats: Record<string, QStat>;
  bookmarks: string[];
  tests: TestRecord[];
};

const KEY = 'ssc-english-data-v1';
const EMPTY: AppData = { stats: {}, bookmarks: [], tests: [] };

function load(): AppData {
  try {
    const raw = Storage.getItemSync(KEY);
    if (!raw) return EMPTY;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    return {
      stats: parsed.stats ?? {},
      bookmarks: parsed.bookmarks ?? [],
      tests: parsed.tests ?? [],
    };
  } catch {
    return EMPTY;
  }
}

let data: AppData = load();
const listeners = new Set<() => void>();

function commit(next: AppData) {
  data = next;
  try {
    Storage.setItemSync(KEY, JSON.stringify(next));
  } catch {
    // Saving failed; keep the in-memory copy so the session still works.
  }
  listeners.forEach((l) => l());
}

export function useData(): AppData {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => data,
  );
}

export function recordAnswer(id: string, correct: boolean) {
  const prev = data.stats[id] ?? { c: 0, w: 0, last: false };
  commit({
    ...data,
    stats: {
      ...data.stats,
      [id]: { c: prev.c + (correct ? 1 : 0), w: prev.w + (correct ? 0 : 1), last: correct },
    },
  });
}

export function recordAnswers(results: { id: string; correct: boolean }[]) {
  const stats = { ...data.stats };
  for (const { id, correct } of results) {
    const prev = stats[id] ?? { c: 0, w: 0, last: false };
    stats[id] = { c: prev.c + (correct ? 1 : 0), w: prev.w + (correct ? 0 : 1), last: correct };
  }
  commit({ ...data, stats });
}

export function toggleBookmark(id: string) {
  const has = data.bookmarks.includes(id);
  commit({
    ...data,
    bookmarks: has ? data.bookmarks.filter((b) => b !== id) : [...data.bookmarks, id],
  });
}

export function addTest(t: TestRecord) {
  commit({ ...data, tests: [t, ...data.tests].slice(0, 50) });
}

export function resetAll() {
  commit(EMPTY);
}
