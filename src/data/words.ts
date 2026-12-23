/** w = word or phrase, m = meaning, h = Hindi meaning, x = example, l = language of a foreign phrase. */
export type Word = { id: string; w: string; m: string; h?: string; x?: string; l?: string };
export type WordList = { key: string; name: string; desc: string; items: Word[] };

export const WORD_LISTS: WordList[] = require('./v2/words.json');

export const ALL_WORDS: { word: Word; list: WordList }[] = WORD_LISTS.flatMap((list) =>
  list.items.map((word) => ({ word, list })),
);

export const WORD_BY_ID: Record<string, { word: Word; list: WordList }> = Object.fromEntries(ALL_WORDS.map((x) => [x.word.id, x]));

/** Any word by id, including the ones the user added. */
export const findWord = (id: string, mine: Word[]): Word | undefined => WORD_BY_ID[id]?.word ?? mine.find((w) => w.id === id);
