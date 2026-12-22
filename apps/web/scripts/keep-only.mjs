import { existsSync, readdirSync, readFileSync, rmdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const [list, root] = process.argv.slice(2);
const keep = new Set(
  readFileSync(list, 'utf8')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean),
);
let removed = 0;

function visit(pkg) {
  if (!keep.has(pkg)) {
    rmSync(pkg, { recursive: true, force: true });
    removed++;
    return;
  }
  const nested = join(pkg, 'node_modules');
  if (existsSync(nested)) walk(nested);
}

function walk(folder) {
  for (const name of readdirSync(folder)) {
    if (name.startsWith('.')) continue;
    const path = join(folder, name);
    if (!name.startsWith('@')) {
      visit(path);
      continue;
    }
    for (const scoped of readdirSync(path)) visit(join(path, scoped));
    if (readdirSync(path).length === 0) rmdirSync(path);
  }
}

walk(root);
console.log(`keep-only: kept ${keep.size} packages, removed ${removed}`);
