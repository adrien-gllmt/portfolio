// Usage: node scripts/check-commit-message.mjs <file> (the hook) | --range <git range> | - (CI)
// - reads the message a squashed pull request would leave: its title, its number and its description
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const TYPES = ['feat', 'fix', 'docs', 'test', 'refactor', 'perf', 'style', 'build', 'ci', 'chore', 'revert'];
export const SCOPES = ['web', 'cms', 'shared', 'deploy', 'deps', 'ci'];

const HEADER = /^(?<type>[a-z]+)(?:\((?<scope>[^()\s]*)\))?(?<bang>!)?: (?<subject>\S.*)$/;
// Messages Git writes: a revert passes when the line it quotes does. Merges and fixups pass the hook
// only: CI skips merges and refuses a fixup not yet folded in.
const REVERT = /^(?:Revert|Reapply) "(?<quoted>.+)"$/;
const MERGE =
  /^Merge (?:branch|branches|remote-tracking branch|remote-tracking branches|tag|tags|commit|commits|pull request) /;
const FOLD = /^(?<kind>fixup|squash|amend)! /;
const DONE =
  /^(added|adds|adding|changed|changes|changing|fixed|fixes|fixing|made|makes|making|moved|moves|moving|removed|removes|removing|renamed|renames|renaming|updated|updates|updating)\b/;

export function clean(message) {
  const lines = [];
  for (const line of message.replace(/\r\n/g, '\n').split('\n')) {
    if (/^# -+ >8 -+$/.test(line)) break;
    if (!line.startsWith('#')) lines.push(line.trimEnd());
  }
  while (lines.length > 0 && lines[0] === '') lines.shift();
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

export function problems(message, { local = false } = {}) {
  const lines = clean(message);
  if (lines.length === 0) return ['the message is empty'];
  const [first, second] = lines;
  if (local && (MERGE.test(first) || FOLD.test(first))) return [];
  const fold = FOLD.exec(first);
  if (fold) {
    return [
      `a "${fold.groups.kind}!" commit is folded into the one it names (git rebase -i --autosquash) before it lands`,
    ];
  }
  let header = first;
  for (let quoted = REVERT.exec(header); quoted; quoted = REVERT.exec(header)) header = quoted.groups.quoted;
  const reverted = header !== first;
  const parts = HEADER.exec(header);
  if (!parts) return [`the first line is not written as "type(scope): summary"`];
  const { type, scope, bang, subject } = parts.groups;
  const found = [];
  if (!TYPES.includes(type)) found.push(`"${type}" is not a type; the types are ${TYPES.join(', ')}`);
  if (scope !== undefined) {
    if (type === 'docs') {
      if (!/^[a-z][a-z0-9-]*$/.test(scope)) found.push('the scope of a docs commit is a document, such as "readme"');
    } else if (!SCOPES.includes(scope)) {
      found.push(`"${scope}" is not a scope; the scopes are ${SCOPES.join(', ')}`);
    }
  }
  if (header.length > 72) found.push(`the first line is ${header.length} characters long; 72 at most`);
  if (/^[A-Z]/.test(subject)) found.push('the summary starts with a capital letter');
  if (subject.endsWith('.')) found.push('the summary ends with a full stop');
  const done = DONE.exec(subject);
  if (done) found.push(`the summary says what was done ("${done[0]}"), not what the commit does ("add", "fix")`);
  if (second !== undefined && second !== '') found.push('a blank line comes between the first line and the rest');
  // The footer of a breaking change was checked when the reverted commit came in.
  if (reverted) return found;
  const breaking = lines.slice(1).some((line) => /^BREAKING[ -]CHANGE: \S/.test(line));
  if (bang && !breaking) found.push('a "!" needs a "BREAKING CHANGE:" footer that says what breaks');
  if (breaking && !bang) found.push('a "BREAKING CHANGE:" footer needs a "!" after the scope');
  return found;
}

const git = (args) => execFileSync('git', args, { encoding: 'utf8' });

function main(args) {
  let messages;
  const local = args.length === 1 && args[0] !== '-';
  if (args[0] === '--range' && args[1]) {
    const commits = git(['log', '--no-merges', '--reverse', '--format=%h %an', args[1]]).split('\n').filter(Boolean);
    // Dependabot writes its own messages, some of them long
    const shas = commits.filter((line) => !line.endsWith(' dependabot[bot]')).map((line) => line.split(' ')[0]);
    messages = shas.map((sha) => [sha, git(['log', '-1', '--format=%B', sha])]);
  } else if (args[0] === '-') {
    messages = [['The pull request', readFileSync(0, 'utf8')]];
  } else if (local) {
    messages = [['This commit', readFileSync(args[0], 'utf8')]];
  } else {
    console.error('Usage: node scripts/check-commit-message.mjs <file> | --range <git range> | -');
    process.exit(2);
  }
  let refused = 0;
  for (const [label, message] of messages) {
    const found = problems(message, { local });
    if (found.length === 0) continue;
    refused += 1;
    console.error(`${label}: ${clean(message)[0] ?? ''}`);
    for (const problem of found) console.error(`  - ${problem}`);
  }
  if (refused > 0) {
    console.error('\nCommit messages are written as "Branches and commits" in HANDBOOK.md says, for example:');
    console.error('  feat(web): show the reading time on every post');
    process.exit(1);
  }
}

if (import.meta.main) main(process.argv.slice(2));
