#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveAppVersion } from './app-version.mjs';

const repoRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));

function parseArgs(argv) {
  let checkOnly = false;
  let skipNotarize = false;

  for (const arg of argv) {
    if (arg === '--check-only') {
      checkOnly = true;
    } else if (arg === '--skip-notarize') {
      skipNotarize = true;
    } else if (arg === '-h' || arg === '--help') {
      console.log(`Usage: node scripts/build-mac-signed.mjs [options]

Options:
  --check-only       Validate signing identity, Xcode tools, and notarization config without building
  --skip-notarize    Sign .app and .dmg with Developer ID Application, skipping notarization and stapling
`);
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  return { checkOnly, skipNotarize };
}

function loadEnvFile(filePath, env) {
  if (!existsSync(filePath)) return false;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in env) || env[key] === '') {
      env[key] = value;
    }
  }
  return true;
}

function runTool(cmd, args, options = {}) {
  const res = spawnSync(cmd, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    ...options,
  });
  const combined = [res.stdout || '', res.stderr || ''].filter(Boolean).join('\n').trim();
  return {
    status: res.status ?? 1,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
    combined,
  };
}

function runStep(cmd, args, env) {
  const res = spawnSync(cmd, args, {
    cwd: repoRoot,
    env,
    stdio: 'inherit',
  });
  if (res.status !== 0) {
    throw new Error(`Command failed (${res.status ?? 'unknown'}): ${cmd} ${args.join(' ')}`);
  }
}

function listCodeSigningIdentities(keychainPath) {
  const args = ['find-identity', '-v', '-p', 'codesigning'];
  if (keychainPath) args.push(keychainPath);
  const res = runTool('security', args);
  if (res.status !== 0) {
    throw new Error(`Failed to query macOS keychain identities:\n${res.combined}`);
  }

  const identities = [];
  for (const line of res.combined.split(/\r?\n/)) {
    const match = /^\s*\d+\)\s+([0-9A-Fa-f]{40})\s+"(.+)"$/.exec(line);
    if (match) {
      identities.push({ hash: match[1].toUpperCase(), name: match[2] });
    }
  }
  return identities;
}

function formatIdentities(identities) {
  if (identities.length === 0) return '  (none)';
  return identities.map((id, index) => `  ${index + 1}) ${id.hash} "${id.name}"`).join('\n');
}

function resolveDeveloperIdIdentity(requestedIdentity, keychainPath) {
  const allIdentities = listCodeSigningIdentities(keychainPath);
  const devIdIdentities = allIdentities.filter((id) =>
    id.name.startsWith('Developer ID Application:')
  );

  if (requestedIdentity && requestedIdentity.trim() !== '') {
    const needle = requestedIdentity.trim();
    const matched = allIdentities.find(
      (id) => id.name === needle || id.hash === needle.toUpperCase()
    );
    if (!matched) {
      throw new Error(
        `Configured APPLE_SIGNING_IDENTITY "${needle}" was not found among valid keychain identities.\n` +
          `Available valid identities:\n${formatIdentities(allIdentities)}`
      );
    }
    if (!matched.name.startsWith('Developer ID Application:')) {
      throw new Error(
        `Configured APPLE_SIGNING_IDENTITY "${matched.name}" is not a "Developer ID Application" certificate.\n` +
          `Apple notarization and Gatekeeper distribution require a "Developer ID Application" certificate.`
      );
    }
    return matched;
  }

  if (devIdIdentities.length === 1) {
    return devIdIdentities[0];
  }

  if (devIdIdentities.length === 0) {
    throw new Error(
      `No valid "Developer ID Application" certificate found in the keychain${
        keychainPath ? ` (${keychainPath})` : ''
      }.\n` +
        `Currently available valid identities:\n${formatIdentities(allIdentities)}\n\n` +
        `Next steps:\n` +
        `  1. In Apple Developer portal (Certificates, Identifiers & Profiles), create a "Developer ID Application" certificate (Account Holder role required).\n` +
        `  2. Double-click or import the certificate (.cer + private key / .p12) into your login Keychain.\n` +
        `  3. Re-run: pnpm desktop:check:mac:signing`
    );
  }

  throw new Error(
    `Multiple "Developer ID Application" certificates found; set APPLE_SIGNING_IDENTITY to choose one:\n` +
      `${formatIdentities(devIdIdentities)}`
  );
}

function expandHome(inputPath) {
  if (inputPath === '~') return homedir();
  if (inputPath.startsWith('~/')) return join(homedir(), inputPath.slice(2));
  return inputPath;
}

function resolveNotarizationConfig(env) {
  const notaryCheck = runTool('xcrun', ['notarytool', '--version']);
  if (notaryCheck.status !== 0) {
    throw new Error(`xcrun notarytool is unavailable:\n${notaryCheck.combined}`);
  }
  const staplerCheck = runTool('xcrun', ['--find', 'stapler']);
  if (staplerCheck.status !== 0) {
    throw new Error(`xcrun stapler is unavailable:\n${staplerCheck.combined}`);
  }

  const apiKey = env.APPLE_API_KEY?.trim();
  const apiIssuer = env.APPLE_API_ISSUER?.trim();
  const missing = [];
  if (!apiKey) missing.push('APPLE_API_KEY');
  if (!apiIssuer) missing.push('APPLE_API_ISSUER');

  const rawPath = env.APPLE_API_KEY_PATH?.trim();
  const rawP8 = env.APPLE_API_KEY_P8?.trim();
  if (!rawPath && !rawP8) {
    missing.push('APPLE_API_KEY_PATH (or APPLE_API_KEY_P8)');
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing notarization environment variable(s): ${missing.join(', ')}.\n` +
        `Copy .env.apple.example to .env.apple.local and fill in your App Store Connect API Key details, ` +
        `or run with --skip-notarize to verify local signing only.`
    );
  }

  if (rawPath) {
    const resolvedPath = resolve(repoRoot, expandHome(rawPath));
    if (!existsSync(resolvedPath)) {
      throw new Error(`APPLE_API_KEY_PATH does not exist: ${resolvedPath}`);
    }
    const contents = readFileSync(resolvedPath, 'utf8');
    if (!contents.includes('-----BEGIN PRIVATE KEY-----')) {
      throw new Error(`File at APPLE_API_KEY_PATH is not a valid PEM .p8 private key: ${resolvedPath}`);
    }
    return {
      apiKey,
      apiIssuer,
      keyPath: resolvedPath,
      source: 'APPLE_API_KEY_PATH',
      cleanup: () => {},
    };
  }

  let pem = rawP8;
  if (!pem.includes('-----BEGIN PRIVATE KEY-----')) {
    pem = Buffer.from(rawP8.replace(/\s+/g, ''), 'base64').toString('utf8');
  }
  if (!pem.includes('-----BEGIN PRIVATE KEY-----')) {
    throw new Error(
      'APPLE_API_KEY_P8 is neither valid PEM text nor base64-encoded PEM private key.'
    );
  }

  const tempDir = mkdtempSync(join(tmpdir(), 'reaui-apple-key-'));
  const tempKeyPath = join(tempDir, `AuthKey_${apiKey}.p8`);
  writeFileSync(tempKeyPath, pem.endsWith('\n') ? pem : `${pem}\n`, { mode: 0o600 });
  chmodSync(tempKeyPath, 0o600);

  return {
    apiKey,
    apiIssuer,
    keyPath: tempKeyPath,
    source: 'APPLE_API_KEY_P8 (temp file)',
    cleanup: () => {
      rmSync(tempDir, { recursive: true, force: true });
    },
  };
}

function readBundleMeta(version) {
  const tauriConf = JSON.parse(
    readFileSync(join(repoRoot, 'src-tauri', 'tauri.conf.json'), 'utf8')
  );
  return {
    productName: tauriConf.productName || 'ReaUI',
    version,
    bundleId: tauriConf.identifier,
  };
}

function resolveBuiltArtifacts(meta) {
  const appPath = join(
    repoRoot,
    'target',
    'aarch64-apple-darwin',
    'release',
    'bundle',
    'macos',
    `${meta.productName}.app`
  );
  const dmgDir = join(repoRoot, 'target', 'aarch64-apple-darwin', 'release', 'bundle', 'dmg');
  let dmgPath = join(dmgDir, `${meta.productName}_${meta.version}_aarch64.dmg`);
  if (!existsSync(dmgPath) && existsSync(dmgDir)) {
    const match = readdirSync(dmgDir).find((name) => name.endsWith('aarch64.dmg'));
    if (match) dmgPath = join(dmgDir, match);
  }
  if (!existsSync(appPath)) {
    throw new Error(`Expected .app bundle was not generated at ${appPath}`);
  }
  if (!existsSync(dmgPath)) {
    throw new Error(`Expected .dmg installer was not generated at ${dmgPath}`);
  }
  return { appPath, dmgPath };
}

function isDmgSignedCleanly(dmgPath) {
  const verify = runTool('codesign', ['--verify', '--strict', dmgPath]);
  if (verify.status !== 0) return false;
  const info = runTool('codesign', ['-dvv', dmgPath]);
  if (info.status !== 0) return false;
  const lines = info.combined.split('\n');
  return (
    lines.some((line) => line.startsWith('Authority=Developer ID Application:')) &&
    lines.some((line) => line.startsWith('Timestamp='))
  );
}

function isDmgStapled(dmgPath) {
  return runTool('xcrun', ['stapler', 'validate', dmgPath]).status === 0;
}

function main() {
  if (process.platform !== 'darwin') {
    throw new Error('scripts/build-mac-signed.mjs can only run on macOS.');
  }

  const { checkOnly, skipNotarize } = parseArgs(process.argv.slice(2));
  const env = { ...process.env };
  const loadedLocalEnv = loadEnvFile(join(repoRoot, '.env.apple.local'), env);
  const { version, source } = resolveAppVersion({ root: repoRoot, env });
  const meta = readBundleMeta(version);
  const keychainPath = env.APPLE_KEYCHAIN_PATH?.trim() || null;

  const identity = resolveDeveloperIdIdentity(env.APPLE_SIGNING_IDENTITY, keychainPath);
  const notarization = skipNotarize ? null : resolveNotarizationConfig(env);

  try {
    if (checkOnly) {
      console.log('macOS signing preflight OK');
      console.log(`  Version:          ${meta.version} (${source})`);
      console.log(`  Bundle ID:        ${meta.bundleId}`);
      console.log(`  Target:           aarch64-apple-darwin`);
      console.log(`  Env file:         ${loadedLocalEnv ? '.env.apple.local loaded' : 'using process env'}`);
      console.log(`  Signing identity: ${identity.name} (${identity.hash})`);
      if (keychainPath) {
        console.log(`  Keychain:         ${keychainPath}`);
      }
      if (notarization) {
        console.log(`  Notarization:     App Store Connect API Key`);
        console.log(`  APPLE_API_KEY:    ${notarization.apiKey}`);
        console.log(`  APPLE_API_ISSUER: ${notarization.apiIssuer}`);
        console.log(`  Private key:      ${notarization.source}`);
      } else {
        console.log('  Notarization:     skipped (--skip-notarize)');
      }
      return;
    }

    runStep(process.execPath, [join(repoRoot, 'scripts', 'clean-dmg-mounts.mjs')], env);

    const buildEnv = { ...env, APPLE_SIGNING_IDENTITY: identity.name, REAUI_VERSION: meta.version };
    if (skipNotarize) {
      delete buildEnv.APPLE_API_KEY;
      delete buildEnv.APPLE_API_ISSUER;
      delete buildEnv.APPLE_API_KEY_PATH;
      delete buildEnv.APPLE_ID;
      delete buildEnv.APPLE_PASSWORD;
      delete buildEnv.APPLE_TEAM_ID;
    } else {
      buildEnv.APPLE_API_KEY = notarization.apiKey;
      buildEnv.APPLE_API_ISSUER = notarization.apiIssuer;
      buildEnv.APPLE_API_KEY_PATH = notarization.keyPath;
    }

    if (keychainPath) {
      delete buildEnv.APPLE_CERTIFICATE;
      delete buildEnv.APPLE_CERTIFICATE_PASSWORD;
    }

    console.log(`Building and signing ${meta.productName} ${meta.version} (${meta.bundleId}) with "${identity.name}"...`);
    runStep(
      'pnpm',
      [
        'exec',
        'tauri',
        'build',
        '--target',
        'aarch64-apple-darwin',
        '--bundles',
        'app,dmg',
        '--config',
        JSON.stringify({ version: meta.version }),
      ],
      buildEnv
    );

    const { appPath, dmgPath } = resolveBuiltArtifacts(meta);

    if (!isDmgSignedCleanly(dmgPath)) {
      console.log(`Signing DMG with "${identity.name}"...`);
      const signArgs = ['--force', '--timestamp', '--sign', identity.name];
      if (keychainPath) signArgs.push('--keychain', keychainPath);
      signArgs.push(dmgPath);
      runStep('codesign', signArgs, env);
    }

    if (!skipNotarize && !isDmgStapled(dmgPath)) {
      console.log(`Submitting DMG for Apple notarization: ${dmgPath}`);
      runStep(
        'xcrun',
        [
          'notarytool',
          'submit',
          dmgPath,
          '--key',
          notarization.keyPath,
          '--key-id',
          notarization.apiKey,
          '--issuer',
          notarization.apiIssuer,
          '--wait',
        ],
        env
      );
      console.log(`Stapling notarization ticket onto DMG: ${dmgPath}`);
      runStep('xcrun', ['stapler', 'staple', dmgPath], env);
    }

    const verifyArgs = [
      join(repoRoot, 'scripts', 'verify-mac-bundle.mjs'),
      '--app',
      appPath,
      '--dmg',
      dmgPath,
    ];
    if (skipNotarize) verifyArgs.push('--skip-notarize');
    runStep(process.execPath, verifyArgs, env);
  } finally {
    notarization?.cleanup();
  }
}

try {
  main();
} catch (error) {
  console.error(`\nError: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
