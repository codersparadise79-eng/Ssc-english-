// Validates every question file: unique ids, distinct options, valid answer index, explanation, passage links, word lists.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/data/', import.meta.url).pathname;
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const topics = [...readFileSync(join(root, 'topics.ts'), 'utf8').matchAll(/^ {2}T\('([a-z_]+)'/gm)].map((m) => m[1]);
const passages = new Map(read('v2/passages.json').map((p) => [p.id, p]));
const ids = new Set();
const used = new Set();
const problems = [];
let total = 0;

const files = ['questions', 'pyq'].flatMap((d) => readdirSync(join(root, d)).filter((f) => f.endsWith('.json')).sort().map((f) => `${d}/${f}`));
files.push('v2/cgl2026.json', 'v2/comprehension.json', 'v2/vocab.json', 'v2/perfection.json');

for (const file of files) {
  const list = read(file);
  const isV2 = file.startsWith('v2/');
  for (const q of list) {
    total++;
    const where = `${file} ${q.id}`;
    const bad = (m) => problems.push(`${where}: ${m}`);
    if (ids.has(q.id)) bad('duplicate id');
    ids.add(q.id);
    if (!Array.isArray(q.o) || q.o.length < 3 || q.o.length > 5) bad('needs 3 to 5 options');
    else if (new Set(q.o.map((o) => o.trim())).size !== q.o.length) bad('duplicate options');
    else if (q.o.some((o) => !o.trim())) bad('empty option');
    if (!Number.isInteger(q.a) || q.a < 0 || q.a >= q.o.length) bad('answer index out of range');
    if (![1, 2, 3].includes(q.d)) bad('difficulty must be 1-3');
    if (!q.q?.trim()) bad('missing question');
    if (!q.e?.trim()) bad('missing explanation');
    if (q.k && !['pyq', 'oth', 'set', 'own'].includes(q.k)) bad('unknown k');
    if (q.k && q.k !== 'own' && !q.src) bad('missing src');
    if (isV2 && !topics.includes(q.t)) bad(`unknown topic ${q.t}`);
    if (q.g) {
      used.add(q.g);
      if (!passages.has(q.g)) bad(`passage ${q.g} not found`);
    }
    for (const s of [q.q, q.e, ...q.o]) if (/\uFFFD|undefined|\bNaN\b/.test(s)) bad('broken text');
  }
  console.log(`${file}: ${list.length}`);
}
for (const p of passages.keys()) if (!used.has(p)) problems.push(`passage ${p} has no questions`);

const wordIds = new Set();
let words = 0;
for (const l of read('v2/words.json')) {
  for (const w of l.items) {
    words++;
    if (wordIds.has(w.id)) problems.push(`words ${w.id}: duplicate id`);
    wordIds.add(w.id);
    if (!w.w?.trim() || !w.m?.trim()) problems.push(`words ${w.id}: missing word or meaning`);
    if (!/[\u0900-\u097f]/.test(w.h ?? '')) problems.push(`words ${w.id}: missing Hindi meaning`);
  }
}
const tagged = new Set();
for (const [rule, list] of Object.entries(read('ruleTags.json'))) {
  for (const id of list) {
    if (!ids.has(id)) problems.push(`rule ${rule}: unknown question ${id}`);
    if (tagged.has(id)) problems.push(`rule ${rule}: ${id} has two rules`);
    tagged.add(id);
  }
}
console.log(`Questions with a grammar rule: ${tagged.size}`);
console.log(`Total: ${total} questions, ${passages.size} passages, ${words} words and phrases`);
if (problems.length) {
  console.error(problems.slice(0, 60).join('\n'), `\n${problems.length} problems`);
  process.exit(1);
}
console.log('All questions valid.');
