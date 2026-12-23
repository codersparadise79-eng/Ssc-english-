import { ALL_QUESTIONS, QUESTION_BY_ID, Question } from './topics';

/** A kind of question that can be practised on its own. note = key of the shortcuts page that explains it. */
export type Pattern = { key: string; group: string; note: string; name: string; desc: string };

export const PATTERNS: Pattern[] = require('./patternList.json');
export const PATTERN_GROUPS = [...new Set(PATTERNS.map((p) => p.group))];
export const PATTERN_BY_KEY: Record<string, Pattern> = Object.fromEntries(PATTERNS.map((p) => [p.key, p]));

/** pattern -> question ids */
const TAGS: Record<string, string[]> = require('./patternTags.json');
const PATTERN_OF: Record<string, string> = {};
const BY_PATTERN: Record<string, Question[]> = {};
for (const p of PATTERNS) {
  BY_PATTERN[p.key] = (TAGS[p.key] ?? []).map((id) => QUESTION_BY_ID[id]).filter(Boolean);
  for (const q of BY_PATTERN[p.key]) PATTERN_OF[q.id] = p.key;
}

export const questionsOfPattern = (key: string) => BY_PATTERN[key] ?? [];
export const patternOf = (id: string): Pattern | undefined => PATTERN_BY_KEY[PATTERN_OF[id]];
/** Number of questions that have a pattern. */
export const TAGGED = ALL_QUESTIONS.filter((q) => PATTERN_OF[q.id]).length;
