import { shuffle } from './session';

/** Quick mental exercises for the basics that most reasoning questions rest on. */
export type DrillItem = { ask: string; prompt: string; options: string[]; correct: number; why: string };
export type Drill = { key: string; name: string; make: () => DrillItem };

const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const DIRS = ['North', 'North-East', 'East', 'South-East', 'South', 'South-West', 'West', 'North-West'];
const rnd = (a: number, b: number) => a + Math.floor(Math.random() * (b - a + 1));
const pick = <T,>(l: T[]) => l[rnd(0, l.length - 1)];

function item(ask: string, prompt: string, answer: string, wrong: string[], why: string): DrillItem {
  const others = [...new Set(wrong)].filter((w) => w !== answer);
  const options = shuffle([answer, ...shuffle(others).slice(0, 3)]);
  return { ask, prompt, options, correct: options.indexOf(answer), why };
}
/** Three or more numbers near the answer, all above 0. */
const near = (n: number, steps: number[]) => {
  const out = steps.flatMap((s) => [n - s, n + s]).filter((x) => x > 0);
  for (let i = 3; out.length < 3; i++) out.push(n + i);
  return out.map(String);
};
const letters = (i: number) => [i - 2, i - 1, i + 1, i + 2].map((x) => AZ[(x + 26) % 26]);

const isPrime = (n: number) => {
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return n > 1;
};
const factor = (n: number) => {
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return i;
  return n;
};

export const DRILLS: Drill[] = [
  {
    key: 'pos',
    name: 'Letter positions',
    make: () => {
      const i = rnd(0, 25);
      if (Math.random() < 0.5) return item('What is the position of this letter?', AZ[i], String(i + 1), near(i + 1, [1, 2]), `${AZ[i]} is letter ${i + 1}.`);
      return item('Which letter is at this position?', String(i + 1), AZ[i], letters(i), `Letter ${i + 1} is ${AZ[i]}.`);
    },
  },
  {
    key: 'rev',
    name: 'Positions from the end',
    make: () => {
      const i = rnd(0, 25);
      return item('What is its position from the end (Z = 1)?', AZ[i], String(26 - i), near(26 - i, [1, 2]), `${AZ[i]} is ${i + 1} from the start, and 27 - ${i + 1} = ${26 - i}.`);
    },
  },
  {
    key: 'opp',
    name: 'Opposite letters',
    make: () => {
      const i = rnd(0, 25);
      return item('What is the opposite letter?', AZ[i], AZ[25 - i], letters(25 - i), `${AZ[i]} is ${i + 1}, ${AZ[25 - i]} is ${26 - i}, and they add up to 27.`);
    },
  },
  {
    key: 'shift',
    name: 'Letter shifts',
    make: () => {
      const i = rnd(0, 25);
      const s = rnd(2, 9) * (Math.random() < 0.5 ? -1 : 1);
      const to = (i + s + 26) % 26;
      return item('Which letter do you reach?', `${AZ[i]} ${s > 0 ? '+' : '-'} ${Math.abs(s)}`, AZ[to], letters(to), `${i + 1} ${s > 0 ? '+' : '-'} ${Math.abs(s)} = ${i + 1 + s}${i + s < 0 || i + s > 25 ? `, which is the same as ${to + 1}` : ''}, so ${AZ[to]}.`);
    },
  },
  {
    key: 'sq',
    name: 'Squares and roots',
    make: () => {
      const n = rnd(6, 30);
      if (Math.random() < 0.6) return item('What is the square?', `${n}²`, String(n * n), [...near(n * n, [10, 20]), String((n + 1) * (n + 1)), String((n - 1) * (n - 1))], `${n} × ${n} = ${n * n}`);
      return item('What is the square root?', `√${n * n}`, String(n), near(n, [1, 2]), `${n} × ${n} = ${n * n}`);
    },
  },
  {
    key: 'cu',
    name: 'Cubes and roots',
    make: () => {
      const n = rnd(3, 15);
      if (Math.random() < 0.6) return item('What is the cube?', `${n}³`, String(n ** 3), [...near(n ** 3, [10, 20]), String((n + 1) ** 3), String((n - 1) ** 3)], `${n} × ${n} × ${n} = ${n ** 3}`);
      return item('What is the cube root?', `∛${n ** 3}`, String(n), near(n, [1, 2]), `${n} × ${n} × ${n} = ${n ** 3}`);
    },
  },
  {
    key: 'mul',
    name: 'Multiplication',
    make: () => {
      const a = rnd(12, 29);
      const b = rnd(3, 19);
      return item('What is the product?', `${a} × ${b}`, String(a * b), [...near(a * b, [10, 2]), String(a * (b + 1)), String(a * (b - 1))], `${a} × ${b} = ${a * b}`);
    },
  },
  {
    key: 'prime',
    name: 'Prime numbers',
    make: () => {
      const primes: number[] = [];
      const not: number[] = [];
      for (let n = 11; n < 180; n += 2) if (n % 5) (isPrime(n) ? primes : not).push(n);
      if (Math.random() < 0.5) {
        const p = pick(primes);
        return item('Which one is a prime number?', '?', String(p), shuffle(not).slice(0, 3).map(String), `${p} has no factors except 1 and itself.`);
      }
      const n = pick(not);
      return item('Which one is not a prime number?', '?', String(n), shuffle(primes).slice(0, 3).map(String), `${n} = ${factor(n)} × ${n / factor(n)}`);
    },
  },
  {
    key: 'day',
    name: 'Days of the week',
    make: () => {
      const d = rnd(0, 6);
      const n = rnd(9, 120);
      const back = Math.random() < 0.35;
      const to = (d + (back ? -n : n) + 7 * 30) % 7;
      const r = n % 7;
      return item(back ? `Today is ${DAYS[d]}. What day was it?` : `Today is ${DAYS[d]}. What day will it be?`, `${n} days ${back ? 'ago' : 'later'}`, DAYS[to], DAYS.filter((_, i) => i !== to), `${n} ÷ 7 leaves ${r}. ${r ? `Count ${r} ${back ? 'back' : 'forward'} from ${DAYS[d]}: ${DAYS[to]}.` : 'So the day is the same.'}`);
    },
  },
  {
    key: 'turn',
    name: 'Turns and directions',
    make: () => {
      const d = rnd(0, 7);
      const g = pick([45, 90, 135, 180, 225, 270]);
      const cw = Math.random() < 0.5;
      const to = (d + (cw ? 1 : -1) * (g / 45) + 16) % 8;
      return item(`You are facing ${DIRS[d]}. Where do you face after this turn?`, `${g}° ${cw ? 'clockwise' : 'anticlockwise'}`, DIRS[to], DIRS.filter((_, i) => i !== to), `${g}° is ${g / 45} ${g === 45 ? 'step' : 'steps'} of 45° ${cw ? 'to the right' : 'to the left'}: ${DIRS[to]}.`);
    },
  },
  {
    key: 'mirror',
    name: 'Clock in a mirror',
    make: () => {
      const t = rnd(12, 131) * 5; // 1:00 to 10:55
      const show = (x: number) => `${Math.floor((((x % 720) + 720) % 720) / 60) || 12}:${String((((x % 60) + 60) % 60)).padStart(2, '0')}`;
      const real = 720 - t;
      return item('A clock in a mirror shows this time. What is the real time?', show(t), show(real), [show(real + 60), show(real - 60), show(real + 30), show(real + 10)], `11:60 - ${show(t)} = ${show(real)}`);
    },
  },
];

export const DRILL_BY_KEY: Record<string, Drill> = Object.fromEntries(DRILLS.map((d) => [d.key, d]));
