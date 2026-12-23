import { Question, QUESTION_BY_ID, TOPIC_BY_KEY } from '../data/topics';

/** A question prepared for display: options possibly shuffled, with the correct index remapped. */
export type SessionItem = {
  question: Question;
  options: string[];
  correct: number;
  /** Original option index at each position, so a saved session can be restored exactly. */
  order: number[];
};

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Explanations in book and exam questions refer to options by letter, so only the older questions are shuffled. */
const canShuffle = (q: Question) => q.i === undefined && TOPIC_BY_KEY[q.topic].shuffleOptions;

export function withOrder(question: Question, order: number[]): SessionItem {
  return { question, options: order.map((i) => question.o[i]), correct: order.indexOf(question.a), order };
}

export function prepare(question: Question): SessionItem {
  const natural = question.o.map((_, i) => i);
  return withOrder(question, canShuffle(question) ? shuffle(natural) : natural);
}

/** Shuffles questions but keeps the questions of one passage together and in their original order. */
export function shuffleKeepingGroups(questions: Question[]): Question[] {
  const units = new Map<string, Question[]>();
  for (const q of questions) {
    const key = q.g ?? q.id;
    const u = units.get(key);
    if (u) u.push(q);
    else units.set(key, [q]);
  }
  return shuffle([...units.values()]).flat();
}

export function buildSession(questions: Question[], limit?: number): SessionItem[] {
  const all = shuffleKeepingGroups(questions);
  return (limit ? all.slice(0, limit) : all).map(prepare);
}

/** Picks questions spread evenly across topics. Passage questions come as whole sets of up to five. */
export function buildMixed(pool: Question[], count: number): SessionItem[] {
  const single = pool.filter((q) => !q.g);
  const grouped = new Map<string, Question[]>();
  for (const q of pool) {
    if (!q.g) continue;
    const g = grouped.get(q.g);
    if (g) g.push(q);
    else grouped.set(q.g, [q]);
  }
  const picked: Question[] = [];
  // One passage or cloze set in every 25 questions, if there are any
  const sets = shuffle([...grouped.values()].filter((g) => g.length >= 3));
  const wantSets = single.length ? Math.floor(count / 25) : Math.ceil(count / 5);
  const setQs = sets.slice(0, wantSets).flatMap((g) => g.slice(0, 5)).slice(0, count);

  const byTopic = new Map<string, Question[]>();
  for (const q of shuffle(single)) {
    const l = byTopic.get(q.topic);
    if (l) l.push(q);
    else byTopic.set(q.topic, [q]);
  }
  const lists = shuffle([...byTopic.values()]);
  for (let round = 0; picked.length < count - setQs.length && lists.some((l) => l.length > round); round++) {
    for (const l of lists) {
      if (picked.length >= count - setQs.length) break;
      if (l[round]) picked.push(l[round]);
    }
  }
  return [...shuffle(picked), ...setQs].map(prepare);
}

export function itemsFromIds(ids: string[]): SessionItem[] {
  return ids.map((id) => QUESTION_BY_ID[id]).filter(Boolean).map((q) => withOrder(q, q.o.map((_, i) => i)));
}

/**
 * A Tier 2 test: 45 medium and hard questions with two passages and one cloze test.
 * SSC does not publish how many questions come from each topic, so the mix is this app's own.
 */
export function buildTier2(pool: Question[], count: number): SessionItem[] {
  const groups = new Map<string, Question[]>();
  for (const q of pool) if (q.g) groups.set(q.g, [...(groups.get(q.g) ?? []), q]);
  const pick = (topic: string, sets: number) =>
    shuffle([...groups.values()].filter((g) => g[0].topic === topic && g.length >= 4 && g.some((q) => q.d > 1)))
      .slice(0, sets)
      .flatMap((g) => g.slice(0, 5));
  const reading = [...pick('cloze', 1), ...pick('passage', 2)];
  const single = pool.filter((q) => !q.g && q.d > 1);
  return [...buildMixed(single, count - reading.length), ...reading.map(prepare)];
}

/** Time for a test of any length at the exam's pace: 25 questions in 15 minutes. */
export const paceMinutes = (count: number) => Math.max(1, Math.ceil(count * 0.6));
