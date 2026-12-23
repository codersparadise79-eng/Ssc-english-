/** One fact on a flashcard: w = front, m = back, x = a hint or a note. */
export type Word = { id: string; w: string; m: string; x?: string };
/** quiz = the facts can be asked as "which one goes with this". */
export type WordList = { key: string; name: string; desc: string; quiz: boolean; items: Word[] };

export const WORD_LISTS: WordList[] = require('./facts.json');

export const ALL_WORDS: { word: Word; list: WordList }[] = WORD_LISTS.flatMap((list) =>
  list.items.map((word) => ({ word, list })),
);

export const WORD_BY_ID: Record<string, { word: Word; list: WordList }> = Object.fromEntries(ALL_WORDS.map((x) => [x.word.id, x]));

/** Any fact by id, including the ones the user added. */
export const findWord = (id: string, mine: Word[]): Word | undefined => WORD_BY_ID[id]?.word ?? mine.find((w) => w.id === id);
