// Only at the top of a Git work tree: not in Docker builds (no Git), nor in a repository this folder sits in
import { execFileSync } from 'node:child_process';
import { chmodSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = realpathSync(resolve(fileURLToPath(new URL('..', import.meta.url))));
let top;
try {
  const options = { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] };
  top = realpathSync(execFileSync('git', ['rev-parse', '--show-toplevel'], options).trim());
} catch {
  process.exit(0);
}
const same = process.platform === 'win32' ? top.toLowerCase() === root.toLowerCase() : top === root;
if (!same) process.exit(0);
execFileSync('git', ['config', 'core.hooksPath', '.githooks'], { cwd: root });
chmodSync(new URL('../.githooks/commit-msg', import.meta.url), 0o755);
