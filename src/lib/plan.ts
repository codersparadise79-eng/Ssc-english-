import { ALL_QUESTIONS, GROUPS, Group, PAPERS, Question, TOPICS, TOPIC_BY_KEY, Topic, TopicKey, questionsOf } from '../data/topics';
import { ALL_WORDS, WORD_LISTS } from '../data/words';
import { PATTERN_BY_KEY, questionsOfPattern } from '../data/patterns';
import { dueQuestions } from './daily';
import { daysToExam, weakPatterns } from './progress';
import { AppData, DayPlan, PlanTask, dayKey, dayNumber } from './store';

/** The last days before the exam are kept for papers and revision. */
const FINAL_DAYS = 7;
const MAX_NEW = 100;
const MIN_NEW = 20;
const TOPICS_A_DAY = 3;
const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);

const midnight = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};
export const TIER2_TITLE = 'Tier 2 reasoning test';

export const papersDone = (data: AppData) => new Set(data.tests.filter((t) => t.paper).map((t) => t.paper));
const testsToday = (data: AppData, paper: boolean) =>
  data.tests.filter((t) => t.date >= midnight() && (paper ? !!t.paper : t.title === TIER2_TITLE)).length;
export const newOf = (data: AppData, key: TopicKey): Question[] => questionsOf(key).filter((q) => !data.stats[q.id] && !data.flags.includes(q.id));

export type Workload = {
  days: number;
  unseen: number;
  papers: number;
  words: number;
  /** New questions a day needed to finish everything, before the daily limit. */
  need: number;
  perDay: number;
  final: boolean;
};

export function workload(data: AppData): Workload | null {
  const days = daysToExam(data.settings.exam);
  if (days === null || days < 0) return null;
  const left = Math.max(1, days);
  const final = left <= FINAL_DAYS;
  const study = left > 2 * FINAL_DAYS ? left - FINAL_DAYS : left;
  const unseen = ALL_QUESTIONS.filter((q) => !data.stats[q.id] && !data.flags.includes(q.id)).length;
  const need = Math.ceil(unseen / study);
  return {
    days,
    unseen,
    papers: PAPERS.length - papersDone(data).size,
    words: ALL_WORDS.filter((w) => !data.words[w.word.id]).length,
    need,
    perDay: Math.min(unseen, final ? MIN_NEW : Math.min(MAX_NEW, Math.max(MIN_NEW, need))),
    final,
  };
}

/** The topic of a group that needs work most: little of it done, or many wrong answers. */
function pickTopic(data: AppData, group: Group, day: number): { topic: Topic; left: number } | null {
  let best: { topic: Topic; left: number; score: number } | null = null;
  TOPICS.filter((t) => t.group === group).forEach((topic, i, all) => {
    const left = newOf(data, topic.key).length;
    if (!left) return;
    let c = 0;
    let n = 0;
    for (const q of questionsOf(topic.key)) {
      const s = data.stats[q.id];
      if (s) {
        c += s.c;
        n += s.c + s.w;
      }
    }
    const weak = n >= 10 ? (1 - c / n) * 0.6 : 0.2;
    const turn = ((i + day) % all.length) / all.length; // so that equal topics take turns
    const score = left / questionsOf(topic.key).length + weak + turn * 0.8;
    if (!best || score > best.score) best = { topic, left, score };
  });
  return best;
}

/** Works out today's tasks from what is still to be done, so days that were missed are spread over the days left. */
export function makePlan(data: AppData): DayPlan | null {
  const w = workload(data);
  if (!w || !data.settings.exam) return null;
  const day = dayNumber();
  const left = Math.max(1, w.days);
  const tasks: PlanTask[] = [];

  const due = dueQuestions(data).length;
  if (due) tasks.push({ kind: 'revise', target: Math.min(due, 40), from: due });

  if (w.unseen) {
    // Three of the groups each day, in turn, so that a day does not have too many small tasks
    const open = GROUPS.map((group) => ({ group, n: TOPICS.filter((t) => t.group === group).reduce((n, t) => n + newOf(data, t.key).length, 0) })).filter((g) => g.n);
    const start = (day * TOPICS_A_DAY) % open.length;
    const today = [...open, ...open].slice(start, start + Math.min(TOPICS_A_DAY, open.length));
    const all = today.reduce((n, g) => n + Math.sqrt(g.n), 0);
    for (const { group, n } of today) {
      const p = pickTopic(data, group, Math.floor((day * TOPICS_A_DAY) / GROUPS.length));
      if (!p) continue;
      const target = Math.min(p.left, round5((w.perDay * Math.sqrt(n)) / all));
      tasks.push({ kind: 'topic', key: p.topic.key, target, from: questionsOf(p.topic.key).length - newOf(data, p.topic.key).length });
    }
  }

  const weak = weakPatterns(data.stats)[0];
  if (weak && day % 2 === 0) tasks.push({ kind: 'pattern', key: weak.pattern.key, target: Math.min(10, weak.count), from: weak.total });

  if (w.words) {
    const open = WORD_LISTS.map((l) => ({ l, left: l.items.filter((x) => !data.words[x.id]).length }))
      .filter((x) => x.left)
      .sort((a, b) => b.left / b.l.items.length - a.left / a.l.items.length);
    const list = open[day % Math.min(3, open.length)];
    const target = Math.min(2, Math.max(1, Math.ceil(w.words / left / 20))) * 20;
    tasks.push({ kind: 'words', key: list.l.key, target: Math.min(target, list.l.items.length), from: data.days[dayKey()]?.w ?? 0 });
  }

  if (w.papers) {
    const every = Math.max(1, Math.floor(left / w.papers));
    if (w.final || day % every === 0) tasks.push({ kind: 'paper', target: Math.min(2, w.papers, Math.max(1, Math.ceil(w.papers / left))), from: testsToday(data, true) });
  }
  if (data.settings.tier2 && new Date().getDay() === 0) tasks.push({ kind: 'tier2', target: 1, from: testsToday(data, false) });
  return { day, exam: data.settings.exam, tasks };
}

export function taskDone(data: AppData, t: PlanTask): number {
  const now = () => {
    switch (t.kind) {
      case 'revise':
        return t.from - dueQuestions(data).length;
      case 'topic':
        return questionsOf(t.key as TopicKey).filter((q) => data.stats[q.id] || data.flags.includes(q.id)).length - t.from;
      case 'pattern':
        return questionsOfPattern(t.key!).reduce((n, q) => n + (data.stats[q.id] ? data.stats[q.id].c + data.stats[q.id].w : 0), 0) - t.from;
      case 'words':
        return (data.days[dayKey()]?.w ?? 0) - t.from;
      case 'paper':
        return testsToday(data, true) - t.from;
      case 'tier2':
        return testsToday(data, false) - t.from;
    }
  };
  return Math.max(0, Math.min(t.target, now()));
}

export function taskText(t: PlanTask): { title: string; detail: string } {
  switch (t.kind) {
    case 'revise':
      return { title: 'Revision', detail: `${t.target} questions that are due today` };
    case 'topic':
      return { title: TOPIC_BY_KEY[t.key as TopicKey].name, detail: `${t.target} new questions` };
    case 'pattern':
      return { title: PATTERN_BY_KEY[t.key!]?.name ?? 'Weak pattern', detail: `${t.target} questions on a weak pattern` };
    case 'words':
      return { title: WORD_LISTS.find((l) => l.key === t.key)?.name ?? 'Facts', detail: `${t.target} flashcards` };
    case 'paper':
      return { title: t.target > 1 ? 'Real papers' : 'Real paper', detail: t.target > 1 ? `${t.target} full papers, 15 minutes each` : 'One full paper, 15 minutes' };
    case 'tier2':
      return { title: TIER2_TITLE, detail: '30 questions, 30 minutes' };
  }
}

/** The saved plan, if it is for today and for the exam date now set. */
export const currentPlan = (data: AppData): DayPlan | null =>
  data.plan && data.plan.day === dayNumber() && data.plan.exam === data.settings.exam ? data.plan : null;

/** Number of tasks finished today. */
export const plansDone = (data: AppData, plan: DayPlan) => plan.tasks.filter((t) => taskDone(data, t) >= t.target).length;
