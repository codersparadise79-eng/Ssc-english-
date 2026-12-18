// Own practice questions
import errorSpotting from './questions/error_spotting.json';
import fillBlanks from './questions/fill_blanks.json';
import sentenceImprovement from './questions/sentence_improvement.json';
import voice from './questions/voice.json';
import narration from './questions/narration.json';
import paraJumbles from './questions/para_jumbles.json';
import synonyms from './questions/synonyms.json';
import antonyms from './questions/antonyms.json';
import idioms from './questions/idioms.json';
import oneWord from './questions/one_word.json';
import spelling from './questions/spelling.json';
// Questions taken from the SSC PDFs (PYQs and topic-wise sets), reviewed and re-explained
import pyqErrorSpotting from './pyq/error_spotting.json';
import pyqFillBlanks from './pyq/fill_blanks.json';
import pyqSentenceImprovement from './pyq/sentence_improvement.json';
import pyqVoice from './pyq/voice.json';
import pyqNarration from './pyq/narration.json';
import pyqParaJumbles from './pyq/para_jumbles.json';
import pyqSpelling from './pyq/spelling.json';

/** pyq = tagged SSC exam question; set = from a CGL/CHSL 2025 topic-wise compilation; own = written for this app. */
export type SourceKind = 'pyq' | 'set' | 'own';

export type RawQuestion = {
  id: string;
  d: number; // difficulty 1 easy, 2 medium, 3 hard
  q: string;
  o: string[];
  a: number;
  e: string;
  src?: string;
  k?: string;
};

export type Question = RawQuestion & { topic: TopicKey; kind: SourceKind };

export type TopicKey =
  | 'error_spotting'
  | 'fill_blanks'
  | 'sentence_improvement'
  | 'voice'
  | 'narration'
  | 'para_jumbles'
  | 'synonyms'
  | 'antonyms'
  | 'idioms'
  | 'one_word'
  | 'spelling';

export type Topic = {
  key: TopicKey;
  name: string;
  group: 'Grammar' | 'Vocabulary';
  instruction: string;
  /** Options can be shown in random order (false where order matters, e.g. "No error" last). */
  shuffleOptions: boolean;
  questions: RawQuestion[];
};

const r = (...lists: unknown[]) => (lists as RawQuestion[][]).flat();

export const TOPICS: Topic[] = [
  {
    key: 'error_spotting',
    name: 'Spotting Errors',
    group: 'Grammar',
    instruction: 'Identify the part of the sentence that contains an error. If there is no error, select "No error".',
    shuffleOptions: false,
    questions: r(errorSpotting, pyqErrorSpotting),
  },
  {
    key: 'fill_blanks',
    name: 'Fill in the Blanks',
    group: 'Grammar',
    instruction: 'Select the most appropriate option to fill in the blank(s).',
    shuffleOptions: true,
    questions: r(fillBlanks, pyqFillBlanks),
  },
  {
    key: 'sentence_improvement',
    name: 'Sentence Improvement',
    group: 'Grammar',
    instruction: 'Select the option that best replaces the highlighted part. If no change is needed, select "No improvement".',
    shuffleOptions: false,
    questions: r(sentenceImprovement, pyqSentenceImprovement),
  },
  {
    key: 'voice',
    name: 'Active & Passive Voice',
    group: 'Grammar',
    instruction: 'Select the option that correctly expresses the sentence in the other voice.',
    shuffleOptions: true,
    questions: r(voice, pyqVoice),
  },
  {
    key: 'narration',
    name: 'Direct & Indirect Speech',
    group: 'Grammar',
    instruction: 'Select the option that correctly converts the sentence into the other form of speech.',
    shuffleOptions: true,
    questions: r(narration, pyqNarration),
  },
  {
    key: 'para_jumbles',
    name: 'Para Jumbles',
    group: 'Grammar',
    instruction: 'Arrange the sentences in the correct order to form a meaningful paragraph.',
    shuffleOptions: true,
    questions: r(paraJumbles, pyqParaJumbles),
  },
  {
    key: 'synonyms',
    name: 'Synonyms',
    group: 'Vocabulary',
    instruction: 'Select the word most similar in meaning to the given word.',
    shuffleOptions: true,
    questions: r(synonyms),
  },
  {
    key: 'antonyms',
    name: 'Antonyms',
    group: 'Vocabulary',
    instruction: 'Select the word most opposite in meaning to the given word.',
    shuffleOptions: true,
    questions: r(antonyms),
  },
  {
    key: 'idioms',
    name: 'Idioms & Phrases',
    group: 'Vocabulary',
    instruction: 'Select the option that best expresses the meaning of the idiom or phrase.',
    shuffleOptions: true,
    questions: r(idioms),
  },
  {
    key: 'one_word',
    name: 'One Word Substitution',
    group: 'Vocabulary',
    instruction: 'Select the word that can be substituted for the given group of words.',
    shuffleOptions: true,
    questions: r(oneWord),
  },
  {
    key: 'spelling',
    name: 'Spelling',
    group: 'Vocabulary',
    instruction: 'Select the correctly spelt word.',
    shuffleOptions: true,
    questions: r(spelling, pyqSpelling),
  },
];

export const TOPIC_BY_KEY: Record<TopicKey, Topic> = Object.fromEntries(
  TOPICS.map((t) => [t.key, t]),
) as Record<TopicKey, Topic>;

const kindOf = (q: RawQuestion): SourceKind => (q.k === 'pyq' ? 'pyq' : q.k === 'set' ? 'set' : 'own');

export const ALL_QUESTIONS: Question[] = TOPICS.flatMap((t) =>
  t.questions.map((q) => ({ ...q, topic: t.key, kind: kindOf(q) })),
);

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q]),
);

export const questionsOf = (key: TopicKey) => ALL_QUESTIONS.filter((q) => q.topic === key);

// ---- Filters shared by topic practice and mock tests
export type Level = 0 | 1 | 2 | 3; // 0 = all
export type SourceFilter = 'all' | 'pyq' | 'set' | 'own';

export const LEVEL_LABEL: Record<Level, string> = { 0: 'All', 1: 'Easy', 2: 'Medium', 3: 'Hard' };
export const SOURCE_LABEL: Record<SourceFilter, string> = {
  all: 'All',
  pyq: 'SSC PYQs',
  set: '2025 sets',
  own: 'Practice',
};

export function applyFilters(qs: Question[], level: Level, source: SourceFilter) {
  return qs.filter((q) => (level === 0 || q.d === level) && (source === 'all' || q.kind === source));
}
