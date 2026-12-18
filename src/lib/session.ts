import { Question, TOPIC_BY_KEY } from '../data/topics';

/** A question prepared for display: options possibly shuffled, with the correct index remapped. */
export type SessionItem = {
  question: Question;
  options: string[];
  correct: number;
};

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function prepare(question: Question): SessionItem {
  const topic = TOPIC_BY_KEY[question.topic];
  if (!topic.shuffleOptions) {
    return { question, options: question.o, correct: question.a };
  }
  const order = shuffle(question.o.map((_, i) => i));
  return {
    question,
    options: order.map((i) => question.o[i]),
    correct: order.indexOf(question.a),
  };
}

export function buildSession(questions: Question[], limit?: number): SessionItem[] {
  const picked = shuffle(questions);
  return (limit ? picked.slice(0, limit) : picked).map(prepare);
}

/** Pick questions spread evenly across topics, as in a sectional mock test. */
export function buildMixed(pool: Question[], count: number): SessionItem[] {
  const byTopic = new Map<string, Question[]>();
  for (const q of shuffle(pool)) {
    const list = byTopic.get(q.topic) ?? [];
    list.push(q);
    byTopic.set(q.topic, list);
  }
  const lists = shuffle([...byTopic.values()]);
  const picked: Question[] = [];
  let round = 0;
  while (picked.length < count && lists.some((l) => l.length > round)) {
    for (const l of lists) {
      if (picked.length >= count) break;
      if (l[round]) picked.push(l[round]);
    }
    round++;
  }
  return shuffle(picked).map(prepare);
}
