import { WORD_LISTS, Word, WORD_BY_ID, WordList } from '../data/words';
import { shuffle } from './session';

export type QuizMode = 'meaning' | 'word' | 'mixed';
export type QuizItem = { word: Word; ask: string; prompt: string; options: string[]; correct: number };

/** What to ask for each list: from the front of the card, and from the back. */
const ASK: Record<string, [string, string]> = {
  logy: ['What does this science or work deal with?', 'What is this study or work called?'],
  inst: ['What does this instrument measure or show?', 'Which instrument is used for this?'],
  unit: ['What does this unit measure?', 'Which unit measures this?'],
  young: ['What is its young one called?', 'Whose young one is this?'],
  sound: ['What is its sound called?', 'Which animal makes this sound?'],
  home: ['Where does it live?', 'Which animal lives here?'],
  group: ['What is a group of these called?', 'A group of what is called this?'],
  work: ['What goes with this worker?', 'Which worker goes with this?'],
  cap: ['What is the capital of this country?', 'Which country has this capital?'],
  cur: ['What is the currency of this country?', 'Which country has this currency?'],
  state: ['What is the capital of this state?', 'Which state has this capital?'],
  dance: ['Which state is this dance from?', 'Which of these is a dance of this state?'],
};

const low = (t: string) => t.toLowerCase();
const words = (t: string) => new Set(low(t).split(/[^a-z]+/).filter((x) => x.length > 3));
/** Two answers that share a word (herd, shed; cells, dry cells) could both be right. */
const close = (a: string, b: string) => {
  if (low(a) === low(b)) return true;
  const x = words(a);
  return [...words(b)].some((w) => x.has(w));
};

const canAsk = (w: Word) => !low(w.m).includes(low(w.w));
export const canQuiz = (l: WordList) => l.quiz;
/** How many facts of a list can be asked. */
export const quizSize = (items: Word[]) => items.filter((w) => WORD_BY_ID[w.id]?.list.quiz && canAsk(w)).length;

/** Makes up to `count` questions from the given facts. Wrong options come from the same list. */
export function buildQuiz(items: Word[], count: number, mode: QuizMode): QuizItem[] {
  const out: QuizItem[] = [];
  for (const w of shuffle(items)) {
    if (out.length >= count) break;
    const list = WORD_BY_ID[w.id]?.list;
    if (!list?.quiz || !canAsk(w)) continue;
    const back = mode === 'word' || (mode === 'mixed' && Math.random() < 0.4);
    const wrong: Word[] = [];
    for (const x of shuffle(WORD_LISTS.find((l) => l.key === list.key)!.items)) {
      if (wrong.length === 3) break;
      // The wrong ones must differ from the right one and from each other, on both sides of the card
      if (x.id === w.id || close(x.m, w.m) || close(x.w, w.w) || wrong.some((y) => close(y.m, x.m))) continue;
      wrong.push(x);
    }
    if (wrong.length < 3) continue;
    const all = shuffle([w, ...wrong]);
    const ask = ASK[list.key] ?? ['What goes with this?', 'What goes with this?'];
    out.push({ word: w, ask: ask[back ? 1 : 0], prompt: back ? w.m : w.w, options: all.map((x) => (back ? x.w : x.m)), correct: all.indexOf(w) });
  }
  return out;
}
