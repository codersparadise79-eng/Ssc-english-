/** w = word or phrase, m = meaning, h = Hindi meaning, x = example. */
export type Word = { id: string; w: string; m: string; h?: string; x?: string };
export type WordList = { key: string; name: string; desc: string; items: Word[] };

export const WORD_LISTS: WordList[] = require('./v2/words.json');

export const ALL_WORDS: { word: Word; list: WordList }[] = WORD_LISTS.flatMap((list) =>
  list.items.map((word) => ({ word, list })),
);
