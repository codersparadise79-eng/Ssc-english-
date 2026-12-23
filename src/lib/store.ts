import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';
import type { ThemeMode } from '../theme';
import type { Word } from '../data/words';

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
  /** The answers are stored too, so the result can be opened again. */
  rev?: boolean;
};

/** Everything needed to show a finished test again. Kept under its own key, only on this phone. */
export type TestReview = {
  items: { id: string; order: number[] }[];
  answers: (number | null)[];
  times: number[];
  seconds: number;
  minutes: number;
  minus: number;
  plus?: number;
};

/** One task of the study plan. `from` is the count when the plan was made, so progress = count now - from. */
export type PlanTask = { kind: 'revise' | 'topic' | 'rule' | 'words' | 'paper' | 'tier2'; key?: string; target: number; from: number };
export type DayPlan = { day: number; exam: string; tasks: PlanTask[] };

export type Label = 'imp' | 'doubt' | 'learn';

/** q = questions answered, c = correct, w = flashcards and quiz words. */
export type DayRecord = { q: number; c: number; w?: number };

/** A test in progress, saved after every change so it can be resumed. */
export type LiveTest = {
  title: string;
  paper?: string;
  minutes: number;
  minus: number;
  /** Marks for a correct answer; 2 when missing. */
  plus?: number;
  items: { id: string; order: number[] }[];
  answers: (number | null)[];
  marked: boolean[];
  times: number[];
  index: number;
  elapsed: number;
};

export type Settings = {
  goal: number;
  theme: ThemeMode;
  font: number;
  /** Exam day as YYYY-MM-DD. */
  exam: string | null;
  /** Hour of the daily reminder, 0-23. */
  remind: number | null;
  /** Go to the next question by itself after a correct answer. */
  autoNext: boolean;
  /** Put a Tier 2 test in the study plan every week. */
  tier2: boolean;
};

export type AppData = {
  stats: Record<string, QStat>;
  bookmarks: string[];
  /** Label of a bookmarked question. */
  labels: Record<string, Label>;
  /** The user's own notes on questions. */
  notes: Record<string, string>;
  /** Saved words from the word lists. */
  stars: string[];
  /** Words the user added. */
  mine: Word[];
  /** Best speed round score for each length in seconds. */
  speed: Record<string, number>;
  /** Listen mode: position reached in each list. */
  heard: Record<string, number>;
  /** Today's part of the study plan. */
  plan: DayPlan | null;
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
  labels: {},
  notes: {},
  stars: [],
  mine: [],
  speed: {},
  heard: {},
  plan: null,
  tests: [],
  days: {},
  words: {},
  flags: [],
  settings: { goal: 50, theme: 'system', font: 1, exam: null, remind: null, autoNext: false, tier2: false },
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
    days: { ...data.days, [k]: { ...d, q: d.q + results.length, c: d.c + results.filter((r) => r.correct).length } },
  });
}

/** Wrong answers from version 1 have no due day; they are treated as due now. */
export const isDue = (s: QStat | undefined, today = dayNumber()) =>
  !!s && (s.n !== undefined ? s.n <= today : !s.last);

export function toggleBookmark(id: string) {
  if (data.bookmarks.includes(id)) removeBookmarks([id]);
  else commit({ bookmarks: [...data.bookmarks, id] });
}

export function removeBookmarks(ids: string[]) {
  const labels = { ...data.labels };
  for (const id of ids) delete labels[id];
  commit({ bookmarks: data.bookmarks.filter((b) => !ids.includes(b)), labels });
}

/** Sets a label, or clears it when the same label is chosen again. */
export function setLabel(id: string, label: Label) {
  const labels = { ...data.labels };
  if (labels[id] === label) delete labels[id];
  else labels[id] = label;
  commit({ labels, bookmarks: data.bookmarks.includes(id) ? data.bookmarks : [...data.bookmarks, id] });
}

export function setNote(id: string, text: string) {
  const notes = { ...data.notes };
  if (text.trim()) notes[id] = text.trim();
  else delete notes[id];
  commit({ notes });
}

export const toggleStar = (id: string) =>
  commit({ stars: data.stars.includes(id) ? data.stars.filter((x) => x !== id) : [...data.stars, id] });

export function saveWord(w: { id?: string; w: string; m: string; x?: string }) {
  const word: Word = { id: w.id ?? `mine-${Date.now()}`, w: w.w.trim(), m: w.m.trim(), ...(w.x?.trim() ? { x: w.x.trim() } : {}) };
  commit({ mine: w.id ? data.mine.map((o) => (o.id === w.id ? word : o)) : [word, ...data.mine] });
}

export const deleteWord = (id: string) =>
  commit({ mine: data.mine.filter((w) => w.id !== id), stars: data.stars.filter((x) => x !== id) });

/** Returns true when this is a new best score. */
export function saveSpeed(seconds: number, score: number): boolean {
  if (score <= (data.speed[seconds] ?? 0)) return false;
  commit({ speed: { ...data.speed, [seconds]: score } });
  return true;
}

export function toggleFlag(id: string) {
  const has = data.flags.includes(id);
  commit({ flags: has ? data.flags.filter((b) => b !== id) : [...data.flags, id] });
}

const reviewKey = (date: number) => `ssc-english-test-${date}`;
/** Answers are kept for the latest tests only, so the app stays small. */
const REVIEWS = 60;

export function addTest(t: TestRecord, review: TestReview) {
  let rev = true;
  try {
    Storage.setItemSync(reviewKey(t.date), JSON.stringify(review));
  } catch {
    rev = false;
  }
  const tests = [{ ...t, rev }, ...data.tests].slice(0, 200);
  let kept = 0;
  commit({
    tests: tests.map((x) => {
      if (!x.rev || ++kept <= REVIEWS) return x;
      Storage.removeItem(reviewKey(x.date)).catch(() => {});
      return { ...x, rev: false };
    }),
  });
}

export function loadReview(date: number): TestReview | null {
  try {
    const raw = Storage.getItemSync(reviewKey(date));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export const saveLive = (live: LiveTest | null) => commit({ live });
export const saveHeard = (list: string, index: number) => commit({ heard: { ...data.heard, [list]: index } });
export const savePlan = (plan: DayPlan | null) => commit({ plan });
export const setSettings = (s: Partial<Settings>) => commit({ settings: { ...data.settings, ...s } });

/** Flashcard result: known moves the card to the next step, otherwise it starts again. */
export function markWord(id: string, known: boolean) {
  const today = dayNumber();
  const prev = data.words[id];
  const b = known ? Math.min((prev?.b ?? 0) + 1, STEPS.length) : 0;
  const k = dayKey();
  const d = data.days[k] ?? { q: 0, c: 0 };
  commit({
    words: { ...data.words, [id]: { b, n: known ? today + STEPS[b - 1] : today } },
    days: { ...data.days, [k]: { ...d, w: (d.w ?? 0) + 1 } },
  });
}

export function resetAll() {
  for (const t of data.tests) if (t.rev) Storage.removeItem(reviewKey(t.date)).catch(() => {});
  commit({ ...DEFAULTS, settings: data.settings });
}

export const exportText = () => JSON.stringify({ app: 'ssc-english', version: 3, data: { ...data, live: null } });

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
