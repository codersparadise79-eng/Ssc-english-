import { Question, QUESTION_BY_ID, TopicKey } from '../data/topics';

/** A question prepared for display: options possibly shuffled, with the correct index remapped. */
export type SessionItem = {
  question: Question;
  options: string[];
  /** Figure of each option, when the options are figures. */
  figs?: string[];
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

/** Options stay in their own order when the explanation or another option refers to their place. */
const canShuffle = (q: Question) => !q.n && !q.of;

export function withOrder(question: Question, order: number[]): SessionItem {
  return {
    question,
    options: order.map((i) => question.o[i]),
    ...(question.of ? { figs: order.map((i) => question.of![i]) } : {}),
    correct: order.indexOf(question.a),
    order,
  };
}

export function prepare(question: Question): SessionItem {
  const natural = question.o.map((_, i) => i);
  return withOrder(question, canShuffle(question) ? shuffle(natural) : natural);
}

export function buildSession(questions: Question[], limit?: number): SessionItem[] {
  const all = shuffle(questions);
  return (limit ? all.slice(0, limit) : all).map(prepare);
}

/** How often a topic is asked, compared with the others: about the mix of a real paper. */
const WEIGHT: Partial<Record<TopicKey, number>> = {
  ana_word: 1, ana_num: 1.5, ana_let: 1.5, odd_word: 1, odd_num: 1, odd_let: 1, ser_num: 2, ser_let: 1.5, ser_blank: 1, cod_let: 1.5, cod_num: 1.2, cod_word: 0.6,
  mat: 2, mis: 1, ari: 0.8, age: 0.4, cal: 0.4, syl: 1.8, sta: 1, ine: 0.4, ven: 1, sju: 0.5, eli: 0.2, blo: 1.5, dir: 0.8, sit: 1, ran: 0.7, log: 0.5, dic: 0.5, wor: 0.5,
  adr: 0.4, fse: 1, fco: 0.7, emb: 0.8, cou: 0.6, mir: 1, pap: 0.4, dcu: 1, mtx: 0.2,
};

/** Picks questions in about the mix of a real paper, without letting large topics crowd out small ones. */
export function buildMixed(pool: Question[], count: number): SessionItem[] {
  const byTopic = new Map<TopicKey, Question[]>();
  for (const q of shuffle(pool)) {
    const l = byTopic.get(q.topic);
    if (l) l.push(q);
    else byTopic.set(q.topic, [q]);
  }
  // Each topic takes its turn sooner the more weight it has; the random part makes every test different
  const turns: { q: Question; at: number }[] = [];
  for (const [topic, list] of byTopic) {
    const step = 1 / (WEIGHT[topic] ?? 1);
    const first = Math.random() * step;
    list.slice(0, count).forEach((q, i) => turns.push({ q, at: first + i * step }));
  }
  const picked = turns.sort((a, b) => a.at - b.at).slice(0, count).map((t) => t.q);
  return shuffle(picked).map(prepare);
}

export function itemsFromIds(ids: string[]): SessionItem[] {
  return ids.map((id) => QUESTION_BY_ID[id]).filter(Boolean).map((q) => withOrder(q, q.o.map((_, i) => i)));
}

/** A Tier 2 test: medium and hard questions only. SSC does not publish the mix of topics, so it is this app's own. */
export const buildTier2 = (pool: Question[], count: number) => buildMixed(pool.filter((q) => q.d > 1), count);

/** Time for a test of any length at the exam's pace: 25 questions in 15 minutes. */
export const paceMinutes = (count: number) => Math.max(1, Math.ceil(count * 0.6));
