/** pyq = SSC exam question; set = from a book, exam not given; own = made for this app. */
export type SourceKind = 'pyq' | 'set' | 'own';

export type Question = {
  id: string;
  topic: TopicKey;
  d: number; // difficulty 1 easy, 2 medium, 3 hard
  q: string;
  /** Text options. Empty strings when the options are figures. */
  o: string[];
  a: number;
  e: string;
  /** Exam, date and shift. */
  src?: string;
  kind: SourceKind;
  /** Question figure and option figures: names in figs.ts. */
  f?: string;
  of?: string[];
  /** Table of numbers or letters below the question. */
  tb?: string[][];
  /** The options must stay in their own order. */
  n?: number;
};

type RawQuestion = Omit<Question, 'topic' | 'kind'> & { t: string; k: string };

export type TopicKey =
  | 'ana_word' | 'ana_num' | 'ana_let' | 'odd_word' | 'odd_num' | 'odd_let'
  | 'ser_num' | 'ser_let' | 'ser_blank' | 'cod_let' | 'cod_num' | 'cod_word'
  | 'mat' | 'mis' | 'ari' | 'age' | 'cal'
  | 'syl' | 'sta' | 'ine' | 'ven' | 'sju' | 'eli'
  | 'blo' | 'dir' | 'sit' | 'ran'
  | 'log' | 'dic' | 'wor' | 'adr'
  | 'fse' | 'fco' | 'emb' | 'cou' | 'mir' | 'pap' | 'dcu' | 'mtx';

export type Group = 'Analogy and odd one out' | 'Series and coding' | 'Maths-based' | 'Logic' | 'People and places' | 'Words' | 'Figures';

export type Topic = { key: TopicKey; name: string; group: Group };

const T = (key: TopicKey, name: string, group: Group): Topic => ({ key, name, group });

export const TOPICS: Topic[] = [
  T('ana_word', 'Word Analogy', 'Analogy and odd one out'),
  T('ana_num', 'Number Analogy', 'Analogy and odd one out'),
  T('ana_let', 'Letter Analogy', 'Analogy and odd one out'),
  T('odd_word', 'Odd One Out: Words', 'Analogy and odd one out'),
  T('odd_num', 'Odd One Out: Numbers', 'Analogy and odd one out'),
  T('odd_let', 'Odd One Out: Letters', 'Analogy and odd one out'),
  T('ser_num', 'Number Series', 'Series and coding'),
  T('ser_let', 'Letter Series', 'Series and coding'),
  T('ser_blank', 'Fill the Series', 'Series and coding'),
  T('cod_let', 'Letter Coding', 'Series and coding'),
  T('cod_num', 'Number Coding', 'Series and coding'),
  T('cod_word', 'Sentence Coding', 'Series and coding'),
  T('mat', 'Mathematical Operations', 'Maths-based'),
  T('mis', 'Missing Number', 'Maths-based'),
  T('ari', 'Arithmetic Reasoning', 'Maths-based'),
  T('age', 'Ages', 'Maths-based'),
  T('cal', 'Calendar and Clock', 'Maths-based'),
  T('syl', 'Syllogism', 'Logic'),
  T('sta', 'Statement and Conclusion', 'Logic'),
  T('ine', 'Inequality', 'Logic'),
  T('ven', 'Venn Diagram', 'Logic'),
  T('sju', 'Situation Judgement', 'Logic'),
  T('eli', 'Eligibility', 'Logic'),
  T('blo', 'Blood Relations', 'People and places'),
  T('dir', 'Direction and Distance', 'People and places'),
  T('sit', 'Sitting Arrangement and Puzzles', 'People and places'),
  T('ran', 'Order, Ranking and Dates', 'People and places'),
  T('log', 'Logical Order of Words', 'Words'),
  T('dic', 'Dictionary Order', 'Words'),
  T('wor', 'Word Formation', 'Words'),
  T('adr', 'Address Matching', 'Words'),
  T('fse', 'Figure Series and Analogy', 'Figures'),
  T('fco', 'Figure Completion', 'Figures'),
  T('emb', 'Hidden Figures', 'Figures'),
  T('cou', 'Counting Figures', 'Figures'),
  T('mir', 'Mirror and Water Images', 'Figures'),
  T('pap', 'Paper Folding and Cutting', 'Figures'),
  T('dcu', 'Cube and Dice', 'Figures'),
  T('mtx', 'Matrix', 'Figures'),
];

export const GROUPS: Group[] = ['Analogy and odd one out', 'Series and coding', 'Maths-based', 'Logic', 'People and places', 'Words', 'Figures'];

export const TOPIC_BY_KEY = Object.fromEntries(TOPICS.map((t) => [t.key, t])) as Record<TopicKey, Topic>;

const load = (list: unknown): Question[] =>
  (list as RawQuestion[]).map(({ t, k, ...q }) => ({ ...q, topic: t as TopicKey, kind: k as SourceKind }));

// The files are loaded with require() so TypeScript does not try to infer a type for thousands of literals.
export const ALL_QUESTIONS: Question[] = [
  ...load(require('./q/analogy.json')),
  ...load(require('./q/series.json')),
  ...load(require('./q/maths.json')),
  ...load(require('./q/logic.json')),
  ...load(require('./q/people.json')),
  ...load(require('./q/words.json')),
  ...load(require('./q/figures.json')),
];

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));

const BY_TOPIC = {} as Record<TopicKey, Question[]>;
for (const t of TOPICS) BY_TOPIC[t.key] = [];
for (const q of ALL_QUESTIONS) BY_TOPIC[q.topic].push(q);

export const questionsOf = (key: TopicKey) => BY_TOPIC[key];

// ---- Filters
export type Level = 0 | 1 | 2 | 3; // 0 = all
export type SourceFilter = 'all' | 'CGL' | 'CHSL' | 'CPO' | 'MTS' | 'app';

export const LEVEL_LABEL: Record<Level, string> = { 0: 'All', 1: 'Easy', 2: 'Medium', 3: 'Hard' };
export const SOURCES: SourceFilter[] = ['all', 'CGL', 'CHSL', 'CPO', 'MTS', 'app'];
export const SOURCE_LABEL: Record<SourceFilter, string> = {
  all: 'All',
  CGL: 'SSC CGL',
  CHSL: 'SSC CHSL',
  CPO: 'SSC CPO',
  MTS: 'SSC MTS',
  app: 'App practice',
};

export const fromSource = (q: Question, s: SourceFilter) =>
  s === 'all' || (s === 'app' ? q.kind === 'own' : q.kind === 'pyq' && !!q.src?.includes(`SSC ${s} `));

export function applyFilters(qs: Question[], level: Level, source: SourceFilter) {
  return qs.filter((q) => (level === 0 || q.d === level) && fromSource(q, source));
}

/** The question in one line of plain text, for lists. */
export const plainText = (q: Question) => q.q.replace(/\s*\n\s*/g, ' ');

// ---- Real papers: the reasoning section of one shift
export type Paper = { key: string; exam: string; date: string; shift: number; ids: string[] };
export const PAPERS: Paper[] = require('./papers.json');
export const EXAMS = [...new Set(PAPERS.map((p) => p.exam))];
