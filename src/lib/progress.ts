import { ALL_QUESTIONS, PAPERS } from '../data/topics';
import { PATTERNS, Pattern, questionsOfPattern } from '../data/patterns';
import { AppData, DayRecord, QStat, dayNumber } from './store';

const parse = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

/** Whole days until the exam; negative once it is over, null when no date is set. */
export const daysToExam = (exam: string | null): number | null => (exam ? dayNumber(parse(exam)) - dayNumber() : null);

/** Reads a date typed as day/month/year. Returns YYYY-MM-DD, or null when it is not a real date. */
export function readDate(text: string): string | null {
  const p = /^\s*(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4}|\d{2})\s*$/.exec(text);
  if (!p) return null;
  const [d, m] = [Number(p[1]), Number(p[2])];
  const y = p[3].length === 2 ? 2000 + Number(p[3]) : Number(p[3]);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return null;
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export const showDate = (iso: string) => iso.split('-').reverse().join('/');

/** The longest run of days in a row with at least one answer. */
export function longestStreak(days: Record<string, DayRecord>): number {
  const nums = Object.keys(days)
    .map((k) => dayNumber(parse(k)))
    .sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  nums.forEach((n, i) => {
    run = i && n === nums[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

export type PatternStat = { pattern: Pattern; count: number; done: number; right: number; total: number; mistakes: number };

export function patternStats(stats: Record<string, QStat>): PatternStat[] {
  return PATTERNS.map((pattern) => {
    const r: PatternStat = { pattern, count: 0, done: 0, right: 0, total: 0, mistakes: 0 };
    for (const q of questionsOfPattern(pattern.key)) {
      r.count++;
      const s = stats[q.id];
      if (!s) continue;
      r.done++;
      r.right += s.c;
      r.total += s.c + s.w;
      if (!s.last) r.mistakes++;
    }
    return r;
  });
}

/** Patterns below 75% with at least five answers, weakest first. */
export const weakPatterns = (stats: Record<string, QStat>) =>
  patternStats(stats)
    .filter((r) => r.total >= 5 && r.right / r.total < 0.75)
    .sort((a, b) => a.right / a.total - b.right / b.total);

export type Milestone = { name: string; now: number; goal: number };

export function milestones(data: AppData): Milestone[] {
  const done = Object.keys(data.stats).length;
  const run = longestStreak(data.days);
  const known = Object.values(data.words).filter((w) => w.b > 0).length;
  const papers = new Set(data.tests.filter((t) => t.paper).map((t) => t.paper)).size;
  const best = Math.max(0, ...data.tests.filter((t) => t.max >= 50).map((t) => Math.round((t.score / t.max) * 50)));
  // For each kind, only the next goal is shown
  const next = (now: number, goals: number[], name: (g: number) => string): Milestone => {
    const goal = goals.find((g) => now < g) ?? goals[goals.length - 1];
    return { name: name(goal), now: Math.min(now, goal), goal };
  };
  return [
    next(done, [100, 500, 1000, 2500, 5000, ALL_QUESTIONS.length], (g) => `Answer ${g.toLocaleString('en-IN')} different questions`),
    next(run, [3, 7, 15, 30, 60, 100], (g) => `Practise ${g} days in a row`),
    next(papers, [1, 5, 15, 30, 60, PAPERS.length], (g) => (g === 1 ? 'Finish your first real paper' : `Finish ${g} real papers`)),
    next(best, [30, 35, 40, 45, 50], (g) => `Score ${g} out of 50 in a full test`),
    next(known, [50, 100, 300, 600], (g) => `Learn ${g} facts`),
  ];
}
