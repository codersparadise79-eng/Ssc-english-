import errorSpotting from './questions/error_spotting.json';
import fillBlanks from './questions/fill_blanks.json';
import sentenceImprovement from './questions/sentence_improvement.json';
import voice from './questions/voice.json';
import narration from './questions/narration.json';
import synonyms from './questions/synonyms.json';
import antonyms from './questions/antonyms.json';
import idioms from './questions/idioms.json';
import oneWord from './questions/one_word.json';
import spelling from './questions/spelling.json';

export type RawQuestion = {
  id: string;
  d: number; // difficulty 1-3
  q: string;
  o: string[];
  a: number;
  e: string;
};

export type Question = RawQuestion & { topic: TopicKey };

export type TopicKey =
  | 'error_spotting'
  | 'fill_blanks'
  | 'sentence_improvement'
  | 'voice'
  | 'narration'
  | 'synonyms'
  | 'antonyms'
  | 'idioms'
  | 'one_word'
  | 'spelling';

export type Topic = {
  key: TopicKey;
  name: string;
  short: string;
  instruction: string;
  /** Options can be shown in random order (false where order matters, e.g. "No error" last). */
  shuffleOptions: boolean;
  /** Show options as (a) (b) (c) (d) segments. */
  lettered: boolean;
  questions: RawQuestion[];
};

export const TOPICS: Topic[] = [
  {
    key: 'error_spotting',
    name: 'Spotting Errors',
    short: 'ERR',
    instruction: 'Identify the segment that contains a grammatical error. If there is no error, select "No error".',
    shuffleOptions: false,
    lettered: true,
    questions: errorSpotting,
  },
  {
    key: 'fill_blanks',
    name: 'Fill in the Blanks',
    short: 'FIB',
    instruction: 'Select the most appropriate option to fill in the blank.',
    shuffleOptions: true,
    lettered: false,
    questions: fillBlanks,
  },
  {
    key: 'sentence_improvement',
    name: 'Sentence Improvement',
    short: 'IMP',
    instruction: 'Select the option that best replaces the highlighted part. If no improvement is needed, select "No improvement".',
    shuffleOptions: false,
    lettered: false,
    questions: sentenceImprovement,
  },
  {
    key: 'voice',
    name: 'Active & Passive Voice',
    short: 'VOI',
    instruction: 'Select the option that correctly expresses the sentence in the other voice.',
    shuffleOptions: true,
    lettered: false,
    questions: voice,
  },
  {
    key: 'narration',
    name: 'Direct & Indirect Speech',
    short: 'NAR',
    instruction: 'Select the option that correctly converts the sentence into the other form of speech.',
    shuffleOptions: true,
    lettered: false,
    questions: narration,
  },
  {
    key: 'synonyms',
    name: 'Synonyms',
    short: 'SYN',
    instruction: 'Select the word most similar in meaning to the given word.',
    shuffleOptions: true,
    lettered: false,
    questions: synonyms,
  },
  {
    key: 'antonyms',
    name: 'Antonyms',
    short: 'ANT',
    instruction: 'Select the word most opposite in meaning to the given word.',
    shuffleOptions: true,
    lettered: false,
    questions: antonyms,
  },
  {
    key: 'idioms',
    name: 'Idioms & Phrases',
    short: 'IDI',
    instruction: 'Select the option that best expresses the meaning of the idiom or phrase.',
    shuffleOptions: true,
    lettered: false,
    questions: idioms,
  },
  {
    key: 'one_word',
    name: 'One Word Substitution',
    short: 'OWS',
    instruction: 'Select the word that can be substituted for the given group of words.',
    shuffleOptions: true,
    lettered: false,
    questions: oneWord,
  },
  {
    key: 'spelling',
    name: 'Spelling',
    short: 'SPL',
    instruction: 'Select the correctly spelt word.',
    shuffleOptions: true,
    lettered: false,
    questions: spelling,
  },
];

export const TOPIC_BY_KEY: Record<TopicKey, Topic> = Object.fromEntries(
  TOPICS.map((t) => [t.key, t]),
) as Record<TopicKey, Topic>;

export const ALL_QUESTIONS: Question[] = TOPICS.flatMap((t) =>
  t.questions.map((q) => ({ ...q, topic: t.key })),
);

export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(
  ALL_QUESTIONS.map((q) => [q.id, q]),
);
