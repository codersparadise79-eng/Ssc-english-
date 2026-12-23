import { WORD_LISTS, Word, WORD_BY_ID } from '../data/words';
import { WRONG_PREPOSITIONS } from '../data/prepositions';
import { shuffle } from './session';

export type QuizMode = 'meaning' | 'word' | 'mixed' | 'hindi';
export type QuizItem = { word: Word; ask: string; prompt: string; hint?: string; options: string[]; correct: number };

const STOP = new Set(
  'the and for with that this from who which one able person someone something somebody people thing things being been have has had having not without into very more than them they their his her its also state quality act used make made make being about any other such what when where does doing done over under some used like using cause caused give given take taken especially usually often'.split(' '),
);
const stems = (t: string) =>
  new Set(
    t
      .toLowerCase()
      .replace(/[^a-z\s]/g, ' ')
      .split(/\s+/)
      .filter((x) => x.length > 3 && !STOP.has(x))
      .map((x) => x.slice(0, 5)),
  );

/** One short meaning: the first one when a word has several, without the synonym and antonym lines. */
function shortMeaning(w: Word): string | null {
  const first = w.m.split('\n')[0].replace(/^1\.\s*/, '').trim();
  if (/^Antonyms/.test(first)) return null;
  const t = first.replace(/^Synonyms:\s*/, '').replace(/\.$/, '');
  return t.length < 3 || t.length > 150 ? null : t;
}

type Entry = { w: Word; m: string; key: Set<string>; head: Set<string> };

/** Words whose meaning can be asked: the meaning must be short and must not contain the word itself. */
function entries(items: Word[]): Entry[] {
  const out: Entry[] = [];
  for (const w of items) {
    const m = shortMeaning(w);
    if (!m) continue;
    const head = stems(w.w);
    const own = stems(m);
    if ([...head].some((h) => own.has(h))) continue;
    // Meanings and synonyms, without antonyms, to recognise words that mean nearly the same
    out.push({ w, m, key: stems(w.m.replace(/Antonyms:[^\n]*/g, '').replace(/Synonyms:/g, '') + ' ' + w.w), head });
  }
  return out;
}

const overlap = (a: Set<string>, b: Set<string>) => [...a].some((x) => b.has(x));

const CACHE = new Map<string, Entry[]>();
const listEntries = (key: string) => {
  let e = CACHE.get(key);
  if (!e) {
    e = entries(WORD_LISTS.find((l) => l.key === key)?.items ?? []);
    CACHE.set(key, e);
  }
  return e;
};

/** Confusing words have long explanations, not one meaning, so they are only in the list and flashcards. */
export const canQuiz = (listKey: string) => listKey !== 'confuse';

function prepositionItem(w: Word): QuizItem | null {
  const wrong = WRONG_PREPOSITIONS[w.w];
  if (!wrong) return null;
  const cut = w.w.lastIndexOf(' ');
  const right = w.w.slice(cut + 1);
  const options = shuffle([right, ...wrong]);
  return {
    word: w,
    ask: 'Choose the correct preposition.',
    prompt: `${w.w.slice(0, cut)} ___`,
    hint: w.m,
    options,
    correct: options.indexOf(right),
  };
}

/** Makes up to `count` questions from the given words. Wrong options come from the same list as the word. */
export function buildQuiz(items: Word[], count: number, mode: QuizMode): QuizItem[] {
  const out: QuizItem[] = [];
  const byId = new Map(entries(items).map((e) => [e.w.id, e]));
  for (const w of shuffle(items)) {
    if (out.length >= count) break;
    const listKey = WORD_BY_ID[w.id]?.list.key;
    if (listKey === 'prep') {
      const p = prepositionItem(w);
      if (p) out.push(p);
      continue;
    }
    const e = byId.get(w.id);
    if (!e || listKey === 'confuse') continue;
    const pool = shuffle(listEntries(listKey ?? 'hindu'));
    const fromHindi = mode === 'hindi' && !!w.h;
    const wrong: Entry[] = [];
    for (const x of pool) {
      if (wrong.length === 3) break;
      if (x.w.id === w.id || x.w.h === w.h || overlap(x.key, e.key) || wrong.some((y) => overlap(y.key, x.key))) continue;
      wrong.push(x);
    }
    if (wrong.length < 3) continue;
    const askWord = fromHindi || mode === 'word' || mode === 'hindi' || (mode === 'mixed' && Math.random() < 0.5);
    const all = shuffle([e, ...wrong]);
    out.push({
      word: w,
      ask: askWord ? 'Which word or phrase means this?' : 'What does this mean?',
      prompt: fromHindi ? w.h! : askWord ? e.m : w.w,
      options: all.map((x) => (askWord ? x.w.w : x.m)),
      correct: all.indexOf(e),
    });
  }
  return out;
}

/** How many words of a list can be asked in a quiz. */
export const quizSize = (items: Word[]) =>
  entries(items).filter((e) => !['prep', 'confuse'].includes(WORD_BY_ID[e.w.id]?.list.key ?? '')).length +
  items.filter((w) => WORD_BY_ID[w.id]?.list.key === 'prep' && WRONG_PREPOSITIONS[w.w]).length;
