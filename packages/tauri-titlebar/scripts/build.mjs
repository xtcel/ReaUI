import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const pkgRoot = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const distDir = path.join(pkgRoot, 'dist');

rmSync(distDir, { recursive: true, force: true });

const tscPath = require.resolve('typescript/bin/tsc');
execFileSync(process.execPath, [tscPath, '-p', path.join(pkgRoot, 'tsconfig.build.json')], {
  cwd: pkgRoot,
  stdio: 'inherit',
});

mkdirSync(distDir, { recursive: true });
copyFileSync(
  path.join(pkgRoot, 'src/styles/titlebar.css'),
  path.join(distDir, 'styles.css'),
);
