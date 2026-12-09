// Wraps `tauri build` so the bundle version comes from the git tag instead of a hand-edited file.
//
// `tauri.conf.json` keeps `"version": "../package.json"` for `tauri dev` and local builds without a
// tag; this wrapper passes `--config '{"version":"x.y.z"}'`, which outranks the config file and
// therefore also drives Info.plist, the DMG/installer file names and `tauri::PackageInfo`.
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveAppVersion } from './app-version.mjs';

const require = createRequire(import.meta.url);
const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)));

const usage = `用法：node scripts/desktop-build.mjs [--dry-run] [tauri build 参数…]

版本来源（优先级从高到低）：
  REAUI_VERSION 环境变量 → GitHub tag → HEAD 上的 git tag → package.json

例子：
  node scripts/desktop-build.mjs --target aarch64-apple-darwin --bundles app,dmg
  node scripts/desktop-build.mjs --target x86_64-pc-windows-msvc --bundles nsis,msi`;

const rawArgs = process.argv.slice(2);
if (rawArgs.includes('--help') || rawArgs.includes('-h')) {
    console.log(usage);
    process.exit(0);
}

const dryRun = rawArgs.includes('--dry-run');
const tauriArgs = rawArgs.filter(arg => arg !== '--dry-run');
let resolved;
try {
    resolved = resolveAppVersion({ root });
} catch (error) {
    console.error(`[desktop-build] ${error.message}`);
    process.exit(1);
}
const { version, source } = resolved;
const mergedConfig = JSON.stringify({ version });
const command = ['tauri', 'build', '--config', mergedConfig, ...tauriArgs];

console.log(`[desktop-build] 版本 ${version}（来源：${source}）`);
console.log(`[desktop-build] ${command.join(' ')}`);
if (dryRun) process.exit(0);

try {
    execFileSync(process.execPath, [path.join(root, 'scripts/clean-dmg-mounts.mjs')], {
        cwd: root,
        stdio: 'inherit',
    });
    execFileSync(process.execPath, [require.resolve('@tauri-apps/cli/tauri.js'), 'build', '--config', mergedConfig, ...tauriArgs], {
        cwd: root,
        stdio: 'inherit',
        env: { ...process.env, REAUI_VERSION: version },
    });
} catch (error) {
    process.exit(typeof error.status === 'number' ? error.status : 1);
}
