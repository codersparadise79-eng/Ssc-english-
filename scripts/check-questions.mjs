// Validates the data: unique ids, distinct options, valid answer index, explanation, figures, papers, patterns and facts.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src/data/', import.meta.url).pathname;
const pics = new URL('../assets/q/', import.meta.url).pathname;
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const topicsFile = readFileSync(join(root, 'topics.ts'), 'utf8');
const topics = new Set([...topicsFile.matchAll(/^ {2}T\('([a-z_]+)'/gm)].map((m) => m[1]));
const figs = new Set([...readFileSync(join(root, 'figs.ts'), 'utf8').matchAll(/^ {2}(\w+): \[/gm)].map((m) => m[1]));
const notes = new Set([...readFileSync(join(root, 'notes.ts'), 'utf8').matchAll(/^ {2}[TN]\('(\w+)'/gm)].map((m) => m[1]));
const ids = new Set();
const used = new Set();
const perTopic = {};
const problems = [];

for (const file of readdirSync(join(root, 'q')).sort()) {
  if (!topicsFile.includes(`./q/${file}`)) problems.push(`${file} is not loaded by topics.ts`);
  const list = read(`q/${file}`);
  for (const q of list) {
    const bad = (m) => problems.push(`${file} ${q.id}: ${m}`);
    if (ids.has(q.id)) bad('duplicate id');
    ids.add(q.id);
    if (!topics.has(q.t)) bad(`unknown topic ${q.t}`);
    const t = (perTopic[q.t] ??= [0, 0, 0]);
    t[q.d - 1]++;
    if (!Array.isArray(q.o) || q.o.length < 3 || q.o.length > 5) bad('needs 3 to 5 options');
    else if (q.of) {
      if (q.of.length !== q.o.length) bad('option figures do not match the options');
    } else if (q.o.some((o) => !o.trim())) bad('empty option');
    else if (new Set(q.o.map((o) => o.trim())).size !== q.o.length) bad('duplicate options');
    if (!Number.isInteger(q.a) || q.a < 0 || q.a >= q.o.length) bad('answer index out of range');
    if (![1, 2, 3].includes(q.d)) bad('difficulty must be 1-3');
    if (!q.q?.trim()) bad('missing question');
    if (!q.e?.trim()) bad('missing explanation');
    if (!['pyq', 'set', 'own'].includes(q.k)) bad('unknown k');
    if (q.k === 'pyq' && !/^SSC (CGL|CHSL|CPO|MTS) \d/.test(q.src ?? '')) bad(`bad src ${q.src}`);
    for (const f of [q.f, ...(q.of ?? [])]) {
      if (!f) continue;
      used.add(f);
      if (!figs.has(f)) bad(`figure ${f} not in figs.ts`);
      if (!existsSync(join(pics, `${f}.png`))) bad(`picture ${f}.png not found`);
    }
    if (q.tb && (new Set(q.tb.map((r) => r.length)).size !== 1 || q.tb.length < 2)) bad('table rows have different lengths');
    for (const s of [q.q, q.e, ...q.o, ...(q.tb ?? []).flat()]) if (/\uFFFD|undefined|\bNaN\b|[\u0900-\u097f]/.test(s)) bad('broken text');
  }
  console.log(`${file}: ${list.length}`);
}
for (const f of figs) if (!used.has(f)) problems.push(`figure ${f} is not used`);
for (const t of topics) {
  if (!perTopic[t]) problems.push(`topic ${t} has no questions`);
  else if (perTopic[t].some((n) => n < 3)) problems.push(`topic ${t} has too few questions of one level: ${perTopic[t]}`);
  if (!notes.has(t)) problems.push(`topic ${t} has no shortcuts page`);
}

const papers = read('papers.json');
for (const p of papers) {
  if (p.ids.length < 18) problems.push(`paper ${p.key}: only ${p.ids.length} questions`);
  if (new Set(p.ids).size !== p.ids.length) problems.push(`paper ${p.key}: a question comes twice`);
  for (const id of p.ids) if (!ids.has(id)) problems.push(`paper ${p.key}: unknown question ${id}`);
}
const patterns = new Set(read('patternList.json').map((p) => p.key));
for (const p of read('patternList.json')) if (!notes.has(p.note)) problems.push(`pattern ${p.key}: unknown note ${p.note}`);
const tagged = new Set();
for (const [key, list] of Object.entries(read('patternTags.json'))) {
  if (!patterns.has(key)) problems.push(`unknown pattern ${key}`);
  for (const id of list) {
    if (!ids.has(id)) problems.push(`pattern ${key}: unknown question ${id}`);
    if (tagged.has(id)) problems.push(`pattern ${key}: ${id} has two patterns`);
    tagged.add(id);
  }
}
const factIds = new Set();
for (const l of read('facts.json'))
  for (const w of l.items) {
    if (factIds.has(w.id)) problems.push(`facts ${w.id}: duplicate id`);
    factIds.add(w.id);
    if (!w.w?.trim() || !w.m?.trim()) problems.push(`facts ${w.id}: missing text`);
  }
console.log(`Total: ${ids.size} questions, ${figs.size} pictures, ${papers.length} papers, ${tagged.size} questions with a pattern, ${factIds.size} facts`);
if (problems.length) {
  console.error(problems.slice(0, 60).join('\n'), `\n${problems.length} problems`);
  process.exit(1);
}
console.log('All data valid.');
