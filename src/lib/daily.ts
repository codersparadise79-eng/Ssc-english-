import { ALL_QUESTIONS, Question, QUESTION_BY_ID, TOPICS } from '../data/topics';
import { AppData, dayNumber, isDue } from './store';
import { SessionItem, prepare, shuffle } from './session';

export const DAILY_SIZE = 20;

export function dueQuestions(data: AppData): Question[] {
  const today = dayNumber();
  return Object.keys(data.stats)
    .filter((id) => isDue(data.stats[id], today))
    .map((id) => QUESTION_BY_ID[id])
    .filter((q) => q && !data.flags.includes(q.id));
}

/** Accuracy per topic, weakest first. Only topics with at least 10 answers count. */
export function weakTopics(data: AppData) {
  return TOPICS.map((t) => {
    let c = 0;
    let n = 0;
    for (const q of ALL_QUESTIONS) {
      if (q.topic !== t.key) continue;
      const s = data.stats[q.id];
      if (s) {
        c += s.c;
        n += s.c + s.w;
      }
    }
    return { topic: t, n, acc: n ? c / n : 1 };
  })
    .filter((x) => x.n >= 10)
    .sort((a, b) => a.acc - b.acc);
}

/** 20 questions: up to 8 due for revision, about half of the rest from the weakest topics, the rest mixed. */
export function buildDaily(data: AppData): SessionItem[] {
  const due = shuffle(dueQuestions(data).filter((q) => !q.g)).slice(0, 8);
  const used = new Set(due.map((q) => q.id));
  const fresh = shuffle(ALL_QUESTIONS.filter((q) => !q.g && !data.stats[q.id] && !data.flags.includes(q.id) && !used.has(q.id)));
  const weak = new Set(weakTopics(data).slice(0, 3).map((w) => w.topic.key));
  const out = [...due];
  const wantWeak = weak.size ? Math.ceil((DAILY_SIZE - out.length) / 2) : 0;
  for (const q of fresh) {
    if (out.length >= due.length + wantWeak) break;
    if (weak.has(q.topic)) {
      out.push(q);
      used.add(q.id);
    }
  }
  // Fill the rest topic by topic, so large topics do not crowd out small ones
  const byTopic = shuffle(TOPICS.map((t) => fresh.filter((q) => q.topic === t.key && !used.has(q.id))).filter((l) => l.length));
  for (let r = 0; out.length < DAILY_SIZE && byTopic.some((l) => l.length > r); r++) {
    for (const l of byTopic) if (l[r] && out.length < DAILY_SIZE) out.push(l[r]);
  }
  if (out.length < DAILY_SIZE) {
    const have = new Set(out.map((q) => q.id));
    out.push(...shuffle(ALL_QUESTIONS.filter((q) => !q.g && !have.has(q.id) && !data.flags.includes(q.id))).slice(0, DAILY_SIZE - out.length));
  }
  return shuffle(out).map(prepare);
}
