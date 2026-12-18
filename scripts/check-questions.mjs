// Validates every question file: unique ids, 4 distinct options, valid answer index, explanation present.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = new URL('../src/data/questions/', import.meta.url).pathname;
const ids = new Set();
const problems = [];
let total = 0;

for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
  const list = JSON.parse(readFileSync(join(dir, file), 'utf8'));
  for (const q of list) {
    total++;
    const where = `${file} ${q.id}`;
    if (ids.has(q.id)) problems.push(`${where}: duplicate id`);
    ids.add(q.id);
    if (!Array.isArray(q.o) || q.o.length !== 4) problems.push(`${where}: needs exactly 4 options`);
    else if (new Set(q.o.map((o) => o.trim().toLowerCase())).size !== 4) problems.push(`${where}: duplicate options`);
    if (!Number.isInteger(q.a) || q.a < 0 || q.a > 3) problems.push(`${where}: answer index must be 0-3`);
    if (![1, 2, 3].includes(q.d)) problems.push(`${where}: difficulty must be 1-3`);
    if (!q.q?.trim()) problems.push(`${where}: missing question`);
    if (!q.e?.trim()) problems.push(`${where}: missing explanation`);
  }
  console.log(`${file}: ${list.length}`);
}

console.log(`Total: ${total}`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
console.log('All questions valid.');
