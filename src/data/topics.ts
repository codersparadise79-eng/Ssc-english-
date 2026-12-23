/** pyq = SSC exam question; oth = bank / defence / railway exam question; set = from a practice book; own = written for this app. */
export type SourceKind = 'pyq' | 'oth' | 'set' | 'own';

export type RawQuestion = {
  id: string;
  d: number; // difficulty 1 easy, 2 medium, 3 hard
  q: string;
  o: string[];
  a: number;
  e: string;
  src?: string;
  k?: string;
  /** Question-specific instruction. '' means the question text already says what to do. */
  i?: string;
  /** Passage or cloze group this question belongs to. */
  g?: string;
  /** Topic key, in files that hold several topics. */
  t?: string;
};

export type Question = RawQuestion & { topic: TopicKey; kind: SourceKind };

export type Passage = { id: string; t: string; text: string; src: string; k: string; ty?: string };

export type TopicKey =
  | 'error_spotting'
  | 'fill_blanks'
  | 'sentence_improvement'
  | 'voice'
  | 'narration'
  | 'para_jumbles'
  | 'grammar_basics'
  | 'synonyms'
  | 'antonyms'
  | 'idioms'
  | 'one_word'
  | 'phrasal_verbs'
  | 'homonyms'
  | 'spelling'
  | 'cloze'
  | 'passage';

export type Group = 'Grammar' | 'Vocabulary' | 'Reading';

export type Topic = {
  key: TopicKey;
  name: string;
  group: Group;
  instruction: string;
  /** Own and older questions may be shown with options in random order (false where order matters). */
  shuffleOptions: boolean;
};

const T = (key: TopicKey, name: string, group: Group, shuffleOptions: boolean, instruction: string): Topic => ({
  key,
  name,
  group,
  shuffleOptions,
  instruction,
});

export const TOPICS: Topic[] = [
  T('error_spotting', 'Spotting Errors', 'Grammar', false, 'Identify the part of the sentence that contains an error. If there is no error, select "No error".'),
  T('fill_blanks', 'Fill in the Blanks', 'Grammar', true, 'Select the most appropriate option to fill in the blank(s).'),
  T('sentence_improvement', 'Sentence Improvement', 'Grammar', false, 'Select the option that best replaces the highlighted part. If no change is needed, select "No improvement".'),
  T('voice', 'Active & Passive Voice', 'Grammar', true, 'Select the option that correctly expresses the sentence in the other voice.'),
  T('narration', 'Direct & Indirect Speech', 'Grammar', true, 'Select the option that correctly converts the sentence into the other form of speech.'),
  T('para_jumbles', 'Para Jumbles', 'Grammar', true, 'Arrange the sentences in the correct order to form a meaningful paragraph.'),
  T('grammar_basics', 'Parts of Speech & Clauses', 'Grammar', false, 'Choose the correct option.'),
  T('synonyms', 'Synonyms', 'Vocabulary', true, 'Select the word most similar in meaning to the given word.'),
  T('antonyms', 'Antonyms', 'Vocabulary', true, 'Select the word most opposite in meaning to the given word.'),
  T('idioms', 'Idioms & Phrases', 'Vocabulary', true, 'Select the option that best expresses the meaning of the idiom or phrase.'),
  T('one_word', 'One Word Substitution', 'Vocabulary', true, 'Select the word that can be substituted for the given group of words.'),
  T('phrasal_verbs', 'Phrasal Verbs', 'Vocabulary', true, 'Select the most appropriate phrasal verb.'),
  T('homonyms', 'Homonyms & Homophones', 'Vocabulary', false, 'Choose the correct option.'),
  T('spelling', 'Spelling', 'Vocabulary', true, 'Select the correctly spelt word.'),
  T('cloze', 'Cloze Test', 'Reading', false, 'Read the passage and choose the best option for each blank.'),
  T('passage', 'Reading Comprehension', 'Reading', false, 'Read the passage and answer the question.'),
];

export const GROUPS: Group[] = ['Grammar', 'Vocabulary', 'Reading'];

export const TOPIC_BY_KEY = Object.fromEntries(TOPICS.map((t) => [t.key, t])) as Record<TopicKey, Topic>;

const load = (list: unknown, topic?: TopicKey): Question[] =>
  (list as RawQuestion[]).map((q) => ({
    ...q,
    topic: topic ?? (q.t as TopicKey),
    kind: (q.k as SourceKind) ?? 'own',
  }));

// The files are loaded with require() so TypeScript does not try to infer a type for thousands of literals.
export const ALL_QUESTIONS: Question[] = [
  // Version 1: questions written for the app
  ...load(require('./questions/error_spotting.json'), 'error_spotting'),
  ...load(require('./questions/fill_blanks.json'), 'fill_blanks'),
  ...load(require('./questions/sentence_improvement.json'), 'sentence_improvement'),
  ...load(require('./questions/voice.json'), 'voice'),
  ...load(require('./questions/narration.json'), 'narration'),
  ...load(require('./questions/para_jumbles.json'), 'para_jumbles'),
  ...load(require('./questions/synonyms.json'), 'synonyms'),
  ...load(require('./questions/antonyms.json'), 'antonyms'),
  ...load(require('./questions/idioms.json'), 'idioms'),
  ...load(require('./questions/one_word.json'), 'one_word'),
  ...load(require('./questions/spelling.json'), 'spelling'),
  // Version 1: from the first three PDFs
  ...load(require('./pyq/error_spotting.json'), 'error_spotting'),
  ...load(require('./pyq/fill_blanks.json'), 'fill_blanks'),
  ...load(require('./pyq/sentence_improvement.json'), 'sentence_improvement'),
  ...load(require('./pyq/voice.json'), 'voice'),
  ...load(require('./pyq/narration.json'), 'narration'),
  ...load(require('./pyq/para_jumbles.json'), 'para_jumbles'),
  ...load(require('./pyq/spelling.json'), 'spelling'),
  // Version 2: each file holds several topics
  ...load(require('./v2/cgl2026.json')),
  ...load(require('./v2/comprehension.json')),
  ...load(require('./v2/vocab.json')),
  ...load(require('./v2/perfection.json')),
];

export const PASSAGES: Record<string, Passage> = Object.fromEntries(
  (require('./v2/passages.json') as Passage[]).map((p) => [p.id, p]),
);

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));

const BY_TOPIC = {} as Record<TopicKey, Question[]>;
for (const t of TOPICS) BY_TOPIC[t.key] = [];
for (const q of ALL_QUESTIONS) BY_TOPIC[q.topic].push(q);

export const questionsOf = (key: TopicKey) => BY_TOPIC[key];

// ---- Filters
export type Level = 0 | 1 | 2 | 3; // 0 = all
export type SourceFilter = 'all' | SourceKind;

export const LEVEL_LABEL: Record<Level, string> = { 0: 'All', 1: 'Easy', 2: 'Medium', 3: 'Hard' };
export const SOURCE_LABEL: Record<SourceFilter, string> = {
  all: 'All',
  pyq: 'SSC PYQs',
  oth: 'Other exams',
  set: 'Book practice',
  own: 'App practice',
};

export function applyFilters(qs: Question[], level: Level, source: SourceFilter) {
  return qs.filter((q) => (level === 0 || q.d === level) && (source === 'all' || q.kind === source));
}

// ---- Real papers: every CGL 2026 shift is a complete set of 25 questions
export type Paper = { key: string; date: string; shift: number; ids: string[] };

const ORDER: TopicKey[] = [
  'synonyms', 'antonyms', 'one_word', 'idioms', 'phrasal_verbs', 'homonyms', 'spelling', 'fill_blanks',
  'error_spotting', 'sentence_improvement', 'grammar_basics', 'voice', 'narration', 'para_jumbles', 'cloze', 'passage',
];

export const PAPERS: Paper[] = (() => {
  const m = new Map<string, Question[]>();
  for (const q of ALL_QUESTIONS) {
    if (!q.id.startsWith('c26-') || !q.src) continue;
    const list = m.get(q.src);
    if (list) list.push(q);
    else m.set(q.src, [q]);
  }
  return [...m.entries()]
    .map(([key, qs]) => {
      const p = /(\d\d)\/(\d\d)\/(\d\d) Shift (\d)/.exec(key)!;
      return {
        key,
        date: `20${p[3]}-${p[2]}-${p[1]}`,
        shift: Number(p[4]),
        ids: qs.sort((a, b) => ORDER.indexOf(a.topic) - ORDER.indexOf(b.topic)).map((q) => q.id),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.shift - b.shift);
})();
