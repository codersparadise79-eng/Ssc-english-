import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import type { ThemeMode } from '../theme';

/**
 * Per-question record: total correct, total wrong, whether the latest attempt was correct.
 * b/n are used for spaced revision: b = step reached, n = day number when it is next due.
 */
export type QStat = { c: number; w: number; last: boolean; b?: number; n?: number };

export type TestRecord = {
  date: number;
  score: number;
  max: number;
  correct: number;
  wrong: number;
  skipped: number;
  seconds: number;
  title?: string;
  paper?: string;
};

export type DayRecord = { q: number; c: number };

/** A test in progress, saved after every change so it can be resumed. */
export type LiveTest = {
  title: string;
  paper?: string;
  minutes: number;
  minus: number;
  items: { id: string; order: number[] }[];
  answers: (number | null)[];
  marked: boolean[];
  times: number[];
  index: number;
  elapsed: number;
};

export type Settings = { goal: number; theme: ThemeMode; font: number };

export type AppData = {
  stats: Record<string, QStat>;
  bookmarks: string[];
  tests: TestRecord[];
  days: Record<string, DayRecord>;
  /** Flashcards: b = step reached (0 = still learning), n = day number when next due. */
  words: Record<string, { b: number; n: number }>;
  /** Questions the user reported as wrong; hidden everywhere. */
  flags: string[];
  settings: Settings;
  live: LiveTest | null;
};

const KEY = 'ssc-english-data-v1'; // same key as version 1, so existing progress carries over
const DEFAULTS: AppData = {
  stats: {},
  bookmarks: [],
  tests: [],
  days: {},
  words: {},
  flags: [],
  settings: { goal: 50, theme: 'system', font: 1 },
  live: null,
};

function clean(p: Partial<AppData> | null): AppData {
  return { ...DEFAULTS, ...p, settings: { ...DEFAULTS.settings, ...(p?.settings ?? {}) } };
}

function load(): AppData {
  try {
    const raw = Storage.getItemSync(KEY);
    return raw ? clean(JSON.parse(raw)) : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

let data: AppData = load();
const listeners = new Set<() => void>();

function commit(patch: Partial<AppData>) {
  data = { ...data, ...patch };
  try {
    Storage.setItemSync(KEY, JSON.stringify(data));
  } catch {
    // Saving failed; keep the in-memory copy so the session still works.
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export const useData = (): AppData => useSyncExternalStore(subscribe, () => data);
export const getData = () => data;

// ---- Days
export const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
/** Whole days since 1 Jan 1970 in local time. */
export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);

export function streak(days: Record<string, DayRecord>): number {
  let n = 0;
  const d = new Date();
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1); // today not started yet does not break the streak
  while (days[dayKey(d)]) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

// ---- Answers and spaced revision
/** Days to wait after each successful revision. After the last step the question leaves the revision list. */
export const STEPS = [1, 3, 7, 16, 35];

function nextStat(prev: QStat | undefined, correct: boolean): QStat {
  const today = dayNumber();
  const base = prev ?? { c: 0, w: 0, last: false };
  const s: QStat = { ...base, c: base.c + (correct ? 1 : 0), w: base.w + (correct ? 0 : 1), last: correct };
  if (!correct) {
    s.b = 0;
    s.n = today + STEPS[0];
  } else if (s.n !== undefined && s.n <= today) {
    const b = (s.b ?? 0) + 1;
    if (b >= STEPS.length) {
      delete s.b;
      delete s.n;
    } else {
      s.b = b;
      s.n = today + STEPS[b];
    }
  }
  return s;
}

export function recordAnswers(results: { id: string; correct: boolean }[]) {
  if (!results.length) return;
  const stats = { ...data.stats };
  for (const r of results) stats[r.id] = nextStat(stats[r.id], r.correct);
  const k = dayKey();
  const d = data.days[k] ?? { q: 0, c: 0 };
  commit({
    stats,
    days: { ...data.days, [k]: { q: d.q + results.length, c: d.c + results.filter((r) => r.correct).length } },
  });
}

/** Wrong answers from version 1 have no due day; they are treated as due now. */
export const isDue = (s: QStat | undefined, today = dayNumber()) =>
  !!s && (s.n !== undefined ? s.n <= today : !s.last);

export function toggleBookmark(id: string) {
  const has = data.bookmarks.includes(id);
  commit({ bookmarks: has ? data.bookmarks.filter((b) => b !== id) : [...data.bookmarks, id] });
}

export function toggleFlag(id: string) {
  const has = data.flags.includes(id);
  commit({ flags: has ? data.flags.filter((b) => b !== id) : [...data.flags, id] });
}

export const addTest = (t: TestRecord) => commit({ tests: [t, ...data.tests].slice(0, 200) });
export const saveLive = (live: LiveTest | null) => commit({ live });
export const setSettings = (s: Partial<Settings>) => commit({ settings: { ...data.settings, ...s } });

/** Flashcard result: known moves the card to the next step, otherwise it starts again. */
export function markWord(id: string, known: boolean) {
  const today = dayNumber();
  const prev = data.words[id];
  const b = known ? Math.min((prev?.b ?? 0) + 1, STEPS.length) : 0;
  commit({ words: { ...data.words, [id]: { b, n: known ? today + STEPS[b - 1] : today } } });
}

export const resetAll = () => commit({ ...DEFAULTS, settings: data.settings });

export const exportText = () => JSON.stringify({ app: 'ssc-english', version: 2, data: { ...data, live: null } });

export function importText(text: string): boolean {
  try {
    const p = JSON.parse(text);
    if (p?.app !== 'ssc-english' || typeof p.data?.stats !== 'object') return false;
    commit(clean(p.data));
    return true;
  } catch {
    return false;
  }
}
