import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const siteDist = path.join(root, 'apps/site/dist');
const webDist = path.join(root, 'apps/web/dist');
const pagesDist = path.join(root, 'dist-pages');

function run(cmd, args, extraEnv = {}) {
  execFileSync(cmd, args, {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, ...extraEnv },
  });
}

run('pnpm', ['--filter', '@rea/site', 'build']);
run('pnpm', ['build'], { REA_BASE: '/app/' });

rmSync(pagesDist, { recursive: true, force: true });
mkdirSync(pagesDist, { recursive: true });
cpSync(siteDist, pagesDist, { recursive: true });
cpSync(webDist, path.join(pagesDist, 'app'), { recursive: true });
writeFileSync(path.join(pagesDist, '.nojekyll'), '');

console.log(`Assembled GitHub Pages artifact in ${pagesDist}`);
