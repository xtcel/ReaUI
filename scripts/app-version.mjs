// Resolve the desktop app version at build time so a git tag is the source of truth.
//
// Precedence:
//   1. REAUI_VERSION — set by CI, or by hand for a one-off build.
//   2. GITHUB_REF_TYPE=tag + GITHUB_REF_NAME — tag-triggered GitHub workflows.
//   3. the exact tag on HEAD — local builds from a checked-out release tag.
//   4. package.json — local builds without a tag.
//
// The resolved value feeds both `tauri build --config` (bundle name, Info.plist, installer
// versions, runtime PackageInfo) and the `__REAUI_EDITOR_VERSION__` constant in the About page.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;
const repoRoot = fileURLToPath(new URL('../', import.meta.url));

/** Strips the conventional `v` prefix and rejects anything Tauri cannot parse as semver. */
export function normalizeVersion(raw, source) {
    const value = String(raw ?? '').trim().replace(/^v(?=\d)/i, '');
    if (!SEMVER.test(value)) throw new Error(`${source} 不是合法的 semver 版本：${JSON.stringify(raw)}`);
    return value;
}

/** Returns the tag pointing exactly at HEAD, or null when HEAD is not tagged. */
function exactTag(root) {
    try {
        return execFileSync('git', ['describe', '--tags', '--exact-match', '--match', 'v[0-9]*', 'HEAD'], {
            cwd: root,
            encoding: 'utf8',
            stdio: ['ignore', 'pipe', 'ignore'],
        }).trim() || null;
    } catch {
        return null;
    }
}

export function resolveAppVersion({ root = repoRoot, env = process.env } = {}) {
    const explicit = env.REAUI_VERSION?.trim();
    if (explicit) return { version: normalizeVersion(explicit, 'REAUI_VERSION'), source: 'REAUI_VERSION' };

    const ciTag = env.GITHUB_REF_TYPE === 'tag' ? env.GITHUB_REF_NAME?.trim() : '';
    if (ciTag) return { version: normalizeVersion(ciTag, `GitHub tag ${ciTag}`), source: `GitHub tag ${ciTag}` };

    const tag = exactTag(root);
    if (tag) return { version: normalizeVersion(tag, `git tag ${tag}`), source: `git tag ${tag}` };

    const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));
    return { version: normalizeVersion(pkg.version, 'package.json'), source: 'package.json' };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try {
        const { version, source } = resolveAppVersion();
        console.log(`${version} (${source})`);
    } catch (error) {
        console.error(error.message);
        process.exit(1);
    }
}
