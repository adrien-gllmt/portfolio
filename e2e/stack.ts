// The whole stack as a deploy leaves it, with sample content, for the browser tests:
// node e2e/stack.ts up | down | logs
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { addContent } from './content.ts';
import { addresses, admin, ports, previewSecret, statisticsId } from './settings.ts';

const root = resolve(import.meta.dirname, '..');
// What a deploy leaves on the server: the Compose files, the deploy script and the settings
const server = join(import.meta.dirname, '.server');
// Production's pages can be indexed, staging's can't: the first kind has more to break
const environment = 'production';
const files = ['compose.yaml', `compose.${environment}.yaml`];

const settings = {
  // Over the name in the Compose files, so the test never touches a stack that's really in use
  COMPOSE_PROJECT_NAME: 'portfolio-e2e',
  IMAGE_PREFIX: 'portfolio-e2e',
  POSTGRES_PASSWORD: 'onlyForTheTestStack',
  PAYLOAD_SECRET: 'only for the test stack',
  PREVIEW_SECRET: previewSecret,
  SITE_URL: addresses.site,
  CMS_PUBLIC_URL: addresses.cms,
  PREVIEW_PUBLIC_URL: addresses.preview,
  WEB_PORT: ports.site,
  WEB_PORT_GREEN: ports.siteGreen,
  CMS_PORT: ports.cms,
  PREVIEW_PORT: ports.preview,
  MAIL_PORT: ports.mail,
  SMTP_HOST: 'mailpit',
  SMTP_PORT: 1025,
  MAIL_FROM_ADDRESS: 'site@example.com',
  FIRST_ADMIN_EMAIL: admin.email,
  FIRST_ADMIN_PASSWORD: admin.password,
  STATISTICS_ID: statisticsId,
};

function run(command: string, args: string[], cwd = root) {
  const env = { ...process.env, COMPOSE_PROJECT_NAME: settings.COMPOSE_PROJECT_NAME, CONTENT_VERSION: `${Date.now()}` };
  execFileSync(command, args, { cwd, env, stdio: 'inherit' });
}

function composeWith(composeFiles: string[], ...args: string[]) {
  const from = composeFiles.flatMap((file) => ['-f', file]);
  run('docker', ['compose', '--env-file', join(server, '.env'), ...from, ...args]);
}
const compose = (...args: string[]) => composeWith([...files, 'e2e/compose.yaml'], ...args);

// Windows has no sh of its own: Git's
const sh =
  process.platform === 'win32'
    ? resolve(execFileSync('git', ['--exec-path'], { encoding: 'utf8' }).trim(), '../../../bin/sh.exe')
    : 'sh';
const deploy = (part: 'cms' | 'site') => run(sh, ['deploy.sh', environment, part], server);

function prepareServer() {
  mkdirSync(server, { recursive: true });
  for (const file of files) cpSync(join(root, file), join(server, file));
  cpSync(join(root, 'deploy/deploy.sh'), join(server, 'deploy.sh'));
  const lines = Object.entries(settings).map(([name, value]) => `${name}='${value}'\n`);
  writeFileSync(join(server, '.env'), lines.join(''));
}

const down = () => compose('down', '--volumes', '--remove-orphans');

async function up() {
  // Staging isn't started here, but its file has to be valid too
  composeWith(['compose.yaml', 'compose.staging.yaml'], 'config', '--quiet');
  down();
  compose('build', 'cms', 'seed');
  compose('up', '-d', 'mailpit');
  // A new server's first deploy: the CMS only has its first content
  deploy('cms');
  compose('build', 'web-blue', 'preview');
  deploy('site');
  const page = async (path: string) => (await fetch(addresses.site + path)).text();
  if (!(await page('/')).includes('href="/projects/portfolio/"')) throw new Error('Home lacks the first project');
  if (!(await page('/blog/')).includes('Les articles arrivent bientôt')) {
    throw new Error('Without posts, the blog doesn’t say so');
  }
  // Then content, and the rebuild it asks for
  compose('run', '--rm', 'seed');
  await addContent();
  compose('build', 'web-blue');
  deploy('site');
}

const command = process.argv[2];
prepareServer();
if (command === 'up') await up();
else if (command === 'logs') compose('logs', '--no-color', '--tail', '200');
else if (command === 'down') {
  down();
  rmSync(server, { recursive: true });
} else {
  console.error('Usage: node e2e/stack.ts up | down | logs');
  process.exit(2);
}
