import { ALL_QUESTIONS, QUESTION_BY_ID, Question } from './topics';

/** The grammar rule that a question tests. The tags are in ruleTags.json: rule -> question ids. */
export type RuleKey =
  | 'sva' | 'tense' | 'cond' | 'form' | 'art' | 'noun' | 'pron' | 'adj' | 'comp' | 'prep' | 'conj' | 'order' | 'extra' | 'usage'
  | 'v_simple' | 'v_cont' | 'v_perf' | 'v_modal' | 'v_ques' | 'v_imp'
  | 'n_state' | 'n_ques' | 'n_cmd' | 'n_excl';

export type RuleGroup = 'Grammar rules' | 'Active and passive voice' | 'Direct and indirect speech';
/** note = key of the grammar notes page that explains the rule. */
export type Rule = { key: RuleKey; name: string; desc: string; group: RuleGroup; note: string };

const R = (group: RuleGroup, note: string, key: RuleKey, name: string, desc: string): Rule => ({ key, name, desc, group, note });
const G: RuleGroup = 'Grammar rules';
const V: RuleGroup = 'Active and passive voice';
const N: RuleGroup = 'Direct and indirect speech';

export const RULES: Rule[] = [
  R(G, 'sva', 'sva', 'Subject–verb agreement', 'each, neither…nor, along with, one of'),
  R(G, 'tense', 'tense', 'Tenses', 'past simple or perfect, by the time, stative verbs'),
  R(G, 'tense', 'cond', 'Conditionals and wishes', 'if…would, were, high time, suggest that'),
  R(G, 'verbs', 'form', 'Verb forms', '-ing, to + verb, did + base verb'),
  R(G, 'nouns', 'art', 'Articles', 'a, an, the, no article'),
  R(G, 'nouns', 'noun', 'Nouns', 'uncountable nouns, singular and plural'),
  R(G, 'nouns', 'pron', 'Pronouns and possessives', "its, their, who, which, 's"),
  R(G, 'adj', 'adj', 'Adjectives and adverbs', 'quick or quickly, good or well'),
  R(G, 'structure', 'comp', 'Comparison', 'more, most, than, as…as, senior to'),
  R(G, 'prep', 'prep', 'Prepositions', 'of, for, since, to; and where none is needed'),
  R(G, 'structure', 'conj', 'Conjunctions and pairs', 'not only…but also, no sooner…than, parallel forms'),
  R(G, 'structure', 'order', 'Word order and tags', 'inversion, question tags, misplaced phrases'),
  R(G, 'structure', 'extra', 'Extra words', 'double negatives, saying a thing twice'),
  R(G, 'usage', 'usage', 'Word choice', 'confusing words, phrasal verbs, set phrases'),
  R(V, 'voice', 'v_simple', 'Simple tenses', 'is written, was written'),
  R(V, 'voice', 'v_cont', 'Continuous tenses', 'is being written'),
  R(V, 'voice', 'v_perf', 'Perfect tenses', 'has been written'),
  R(V, 'voice', 'v_modal', 'Modals and future', 'must be written, will be written'),
  R(V, 'voice', 'v_ques', 'Questions', 'By whom was it written?'),
  R(V, 'voice', 'v_imp', 'Commands and requests', 'Let it be written.'),
  R(N, 'narration', 'n_state', 'Statements', 'said that, tense and time changes'),
  R(N, 'narration', 'n_ques', 'Questions', 'asked if, asked where'),
  R(N, 'narration', 'n_cmd', 'Commands, requests, proposals', 'ordered, requested, suggested'),
  R(N, 'narration', 'n_excl', 'Exclamations and wishes', 'exclaimed with joy, wished'),
];

export const RULE_GROUPS: RuleGroup[] = [G, V, N];
export const RULE_BY_KEY = Object.fromEntries(RULES.map((r) => [r.key, r])) as Record<RuleKey, Rule>;

const TAGS: Record<string, string[]> = require('./ruleTags.json');
const RULE_OF: Record<string, RuleKey> = {};
const BY_RULE = {} as Record<RuleKey, Question[]>;
for (const r of RULES) {
  BY_RULE[r.key] = (TAGS[r.key] ?? []).map((id) => QUESTION_BY_ID[id]).filter(Boolean);
  for (const q of BY_RULE[r.key]) RULE_OF[q.id] = r.key;
}

export const questionsOfRule = (key: RuleKey) => BY_RULE[key];
export const ruleOf = (id: string): Rule | undefined => (RULE_OF[id] ? RULE_BY_KEY[RULE_OF[id]] : undefined);
export const TAGGED = ALL_QUESTIONS.filter((q) => RULE_OF[q.id]).length;

/** Short name with its group, for voice and speech rules shown outside their own list. */
export const fullName = (r: Rule) => (r.group === V ? `Voice: ${r.name.toLowerCase()}` : r.group === N ? `Speech: ${r.name.toLowerCase()}` : r.name);
