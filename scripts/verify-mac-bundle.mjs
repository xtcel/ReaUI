#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));

function parseArgs(argv) {
  let appPath = null;
  let dmgPath = null;
  let skipNotarize = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--skip-notarize') {
      skipNotarize = true;
    } else if (arg === '--app') {
      const value = argv[++i];
      if (!value) throw new Error('--app requires a path');
      appPath = resolve(repoRoot, value);
    } else if (arg === '--dmg') {
      const value = argv[++i];
      if (!value) throw new Error('--dmg requires a path');
      dmgPath = resolve(repoRoot, value);
    } else if (arg === '-h' || arg === '--help') {
      console.log(`Usage: node scripts/verify-mac-bundle.mjs [options]

Options:
  --app <path>       Path to .app bundle (default: target/aarch64-apple-darwin/release/bundle/macos/<productName>.app)
  --dmg <path>       Path to .dmg file (default: target/aarch64-apple-darwin/release/bundle/dmg/<productName>_<version>_aarch64.dmg)
  --skip-notarize    Verify Bundle ID and Developer ID signatures only; skip stapler and spctl checks
`);
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { appPath, dmgPath, skipNotarize };
}

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function resolveDefaultPaths() {
  const pkg = readJson(join(repoRoot, 'package.json'));
  const tauriConf = readJson(join(repoRoot, 'src-tauri', 'tauri.conf.json'));
  const productName = tauriConf.productName || 'ReaUI';
  const version = pkg.version || '0.1.0';
  const expectedBundleId = tauriConf.identifier;

  const defaultApp = join(
    repoRoot,
    'target',
    'aarch64-apple-darwin',
    'release',
    'bundle',
    'macos',
    `${productName}.app`
  );

  const dmgDir = join(repoRoot, 'target', 'aarch64-apple-darwin', 'release', 'bundle', 'dmg');
  let defaultDmg = join(dmgDir, `${productName}_${version}_aarch64.dmg`);
  if (!existsSync(defaultDmg) && existsSync(dmgDir)) {
    const match = readdirSync(dmgDir).find((name) => name.endsWith('aarch64.dmg'));
    if (match) {
      defaultDmg = join(dmgDir, match);
    }
  }

  return { defaultApp, defaultDmg, expectedBundleId };
}

function runTool(cmd, args) {
  const res = spawnSync(cmd, args, { encoding: 'utf8' });
  const combined = [res.stdout || '', res.stderr || ''].filter(Boolean).join('\n').trim();
  return {
    status: res.status ?? 1,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
    combined,
    error: res.error,
  };
}

function main() {
  if (process.platform !== 'darwin') {
    console.error('Error: verify-mac-bundle.mjs can only run on macOS.');
    process.exit(1);
  }

  const { appPath: argApp, dmgPath: argDmg, skipNotarize } = parseArgs(process.argv.slice(2));
  const { defaultApp, defaultDmg, expectedBundleId } = resolveDefaultPaths();
  const appPath = argApp || defaultApp;
  const dmgPath = argDmg || defaultDmg;

  const failures = [];
  const check = (label, fn) => {
    try {
      const detail = fn();
      console.log(`[PASS] ${label}${detail ? ` — ${detail}` : ''}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[FAIL] ${label} — ${message}`);
      failures.push({ label, message });
    }
  };

  check('Artifact existence', () => {
    if (!existsSync(appPath)) {
      throw new Error(`.app bundle not found at ${appPath}`);
    }
    if (!existsSync(dmgPath)) {
      throw new Error(`.dmg image not found at ${dmgPath}`);
    }
    return `${appPath} & ${dmgPath}`;
  });

  if (!existsSync(appPath) || !existsSync(dmgPath)) {
    process.exit(1);
  }

  check('Bundle ID matches tauri.conf.json', () => {
    const infoPlist = join(appPath, 'Contents', 'Info.plist');
    const res = runTool('/usr/libexec/PlistBuddy', ['-c', 'Print :CFBundleIdentifier', infoPlist]);
    if (res.status !== 0) {
      throw new Error(res.combined || 'Failed to read CFBundleIdentifier');
    }
    if (res.stdout !== expectedBundleId) {
      throw new Error(`Expected "${expectedBundleId}", got "${res.stdout}"`);
    }
    return res.stdout;
  });

  check('.app code signature verification', () => {
    const verify = runTool('codesign', ['--verify', '--deep', '--strict', '--verbose=2', appPath]);
    if (verify.status !== 0) {
      throw new Error(verify.combined || 'codesign --verify failed');
    }
    const info = runTool('codesign', ['-dvv', appPath]);
    if (info.status !== 0) {
      throw new Error(info.combined || 'codesign -dvv failed');
    }
    const authorityLine = info.combined
      .split('\n')
      .find((line) => line.startsWith('Authority=Developer ID Application:'));
    if (!authorityLine) {
      throw new Error(`Missing "Authority=Developer ID Application:" in codesign info:\n${info.combined}`);
    }
    const flagsLine = info.combined.split('\n').find((line) => line.includes('flags='));
    if (!flagsLine || !/\(.*runtime.*\)/.test(flagsLine)) {
      throw new Error(`Hardened Runtime (runtime flag) not enabled:\n${flagsLine || info.combined}`);
    }
    return `${authorityLine.replace('Authority=', '')} (hardened runtime)`;
  });

  check('.dmg code signature verification', () => {
    const verify = runTool('codesign', ['--verify', '--strict', '--verbose=2', dmgPath]);
    if (verify.status !== 0) {
      throw new Error(verify.combined || 'codesign --verify failed on .dmg');
    }
    const info = runTool('codesign', ['-dvv', dmgPath]);
    if (info.status !== 0) {
      throw new Error(info.combined || 'codesign -dvv failed on .dmg');
    }
    const authorityLine = info.combined
      .split('\n')
      .find((line) => line.startsWith('Authority=Developer ID Application:'));
    if (!authorityLine) {
      throw new Error(`Missing "Authority=Developer ID Application:" on .dmg:\n${info.combined}`);
    }
    const timestampLine = info.combined.split('\n').find((line) => line.startsWith('Timestamp='));
    if (!timestampLine) {
      throw new Error(`Missing secure "Timestamp=" on .dmg signature:\n${info.combined}`);
    }
    return `${authorityLine.replace('Authority=', '')} (${timestampLine})`;
  });

  if (!skipNotarize) {
    check('.app notarization ticket (stapler validate)', () => {
      const res = runTool('xcrun', ['stapler', 'validate', appPath]);
      if (res.status !== 0) {
        throw new Error(res.combined || 'stapler validate failed for .app');
      }
      return 'stapled';
    });

    check('.dmg notarization ticket (stapler validate)', () => {
      const res = runTool('xcrun', ['stapler', 'validate', dmgPath]);
      if (res.status !== 0) {
        throw new Error(res.combined || 'stapler validate failed for .dmg');
      }
      return 'stapled';
    });

    check('.app Gatekeeper assessment (spctl)', () => {
      const res = runTool('spctl', ['-a', '-t', 'exec', '-vv', appPath]);
      if (res.status !== 0 || !/\baccepted\b/i.test(res.combined)) {
        throw new Error(res.combined || 'spctl rejected .app');
      }
      return res.combined.split('\n')[0] || 'accepted';
    });

    check('.dmg Gatekeeper assessment (spctl)', () => {
      const res = runTool('spctl', [
        '-a',
        '-t',
        'open',
        '--context',
        'context:primary-signature',
        '-vv',
        dmgPath,
      ]);
      if (res.status !== 0 || !/\baccepted\b/i.test(res.combined)) {
        throw new Error(res.combined || 'spctl rejected .dmg');
      }
      return res.combined.split('\n')[0] || 'accepted';
    });
  } else {
    console.log('[SKIP] Notarization & Gatekeeper checks skipped (--skip-notarize)');
  }

  if (failures.length > 0) {
    console.error(`\nVerification failed with ${failures.length} error(s).`);
    process.exit(1);
  }

  console.log('\nAll macOS bundle checks passed.');
}

try {
  main();
} catch (error) {
  console.error(`Error: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
