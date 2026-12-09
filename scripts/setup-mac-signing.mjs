#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const DEVELOPER_ID_G2_CA_URL =
  'https://www.apple.com/certificateauthority/DeveloperIDG2CA.cer';

function parseArgs(argv) {
  const opts = {
    keyId: null,
    issuerId: null,
    keyPath: null,
    profile: 'reaui',
    storeDir: join(homedir(), '.asc', 'reaui'),
    reuseLocalP12: null,
    forceNewCert: false,
    skipGhSecrets: false,
    repo: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--') {
      continue;
    } else if (arg === '--key-id') {
      opts.keyId = argv[++i];
    } else if (arg === '--issuer-id') {
      opts.issuerId = argv[++i];
    } else if (arg === '--key-path') {
      opts.keyPath = argv[++i];
    } else if (arg === '--profile') {
      opts.profile = argv[++i];
    } else if (arg === '--store-dir') {
      opts.storeDir = argv[++i];
    } else if (arg === '--reuse-local-p12') {
      opts.reuseLocalP12 = argv[++i];
    } else if (arg === '--force-new-cert') {
      opts.forceNewCert = true;
    } else if (arg === '--skip-gh-secrets') {
      opts.skipGhSecrets = true;
    } else if (arg === '--repo') {
      opts.repo = argv[++i];
    } else if (arg === '-h' || arg === '--help') {
      console.log(`Usage: node scripts/setup-mac-signing.mjs [options]

Automate Apple Developer ID Application certificate provisioning, local Keychain import,
.env.apple.local configuration, and GitHub Actions Secrets sync using asc (asccli.sh).

Options:
  --key-id <id>            App Store Connect API Key ID (default: APPLE_API_KEY)
  --issuer-id <uuid>       App Store Connect API Issuer ID (default: APPLE_API_ISSUER)
  --key-path <path>        Path to AuthKey_<KEY_ID>.p8 (default: APPLE_API_KEY_PATH)
  --profile <name>         asc auth profile name (default: reaui)
  --store-dir <dir>        Backup directory outside repo (default: ~/.asc/reaui)
  --reuse-local-p12 <path> Reuse an existing .p12 file instead of creating a new cert
  --force-new-cert         Create a new DEVELOPER_ID_APPLICATION cert even if backup exists
  --skip-gh-secrets        Do not sync secrets to GitHub Actions via gh
  --repo <owner/repo>      Target GitHub repository for gh secret set
  -h, --help               Show this help
`);
      process.exit(0);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }

  for (const [flag, val] of [
    ['--key-id', opts.keyId],
    ['--issuer-id', opts.issuerId],
    ['--key-path', opts.keyPath],
    ['--profile', opts.profile],
    ['--store-dir', opts.storeDir],
    ['--reuse-local-p12', opts.reuseLocalP12],
    ['--repo', opts.repo],
  ]) {
    if (val === undefined) {
      throw new Error(`${flag} requires a value`);
    }
  }

  return opts;
}

function expandHome(inputPath) {
  if (inputPath === '~') return homedir();
  if (inputPath.startsWith('~/')) return join(homedir(), inputPath.slice(2));
  return inputPath;
}

function loadEnvFile(filePath, env) {
  if (!existsSync(filePath)) return;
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

function assertTool(cmd, args = ['--version'], label = cmd) {
  const res = runTool(cmd, args);
  if (res.status !== 0) {
    throw new Error(`${label} is required but unavailable:\n${res.combined}`);
  }
}

function parseJsonOutput(res, label) {
  if (res.status !== 0) {
    throw new Error(`${label} failed:\n${res.combined}`);
  }
  try {
    return JSON.parse(res.stdout);
  } catch (err) {
    throw new Error(
      `Failed to parse JSON from ${label}: ${err instanceof Error ? err.message : String(err)}\n${res.combined}`
    );
  }
}

function readAppMeta() {
  const conf = JSON.parse(readFileSync(join(repoRoot, 'src-tauri', 'tauri.conf.json'), 'utf8'));
  return {
    productName: conf.productName || 'ReaUI',
    bundleId: conf.identifier,
  };
}

function authenticateAsc(opts, creds, ascEnv) {
  const statusRes = runTool('asc', ['auth', 'status', '--output', 'json'], { env: ascEnv });
  if (statusRes.status === 0 && statusRes.stdout) {
    try {
      const status = JSON.parse(statusRes.stdout);
      const exists = Array.isArray(status.credentials)
        ? status.credentials.some((item) => item?.name === opts.profile)
        : false;
      if (exists) {
        runTool('asc', ['auth', 'logout', '--name', opts.profile, '--confirm'], {
          env: ascEnv,
        });
      }
    } catch {
      // Ignore parse errors; login below will report any auth problem.
    }
  }

  console.log(`Authenticating asc profile "${opts.profile}" (Key ID: ${creds.keyId})...`);
  const loginRes = runTool(
    'asc',
    [
      'auth',
      'login',
      '--name',
      opts.profile,
      '--key-id',
      creds.keyId,
      '--issuer-id',
      creds.issuerId,
      '--private-key',
      creds.keyPath,
      '--fix-permissions',
      '--network',
    ],
    { env: ascEnv }
  );
  if (loginRes.status !== 0) {
    throw new Error(`asc auth login failed:\n${loginRes.combined}`);
  }

  const verifyRes = runTool(
    'asc',
    ['--profile', opts.profile, 'auth', 'status', '--validate', '--output', 'json'],
    { env: ascEnv }
  );
  if (verifyRes.status !== 0) {
    throw new Error(`asc auth status --validate failed:\n${verifyRes.combined}`);
  }
}

function ensureBundleId(opts, meta, ascEnv) {
  console.log(`Checking Bundle ID "${meta.bundleId}" (MAC_OS)...`);
  const listRes = runTool(
    'asc',
    [
      '--profile',
      opts.profile,
      'bundle-ids',
      'list',
      '--identifier',
      meta.bundleId,
      '--platform',
      'MAC_OS',
      '--output',
      'json',
    ],
    { env: ascEnv }
  );
  if (listRes.status !== 0) {
    console.warn(`Warning: unable to query bundle-ids (${listRes.combined}); continuing.`);
    return;
  }

  let parsed;
  try {
    parsed = JSON.parse(listRes.stdout);
  } catch {
    console.warn('Warning: unexpected bundle-ids list response; continuing.');
    return;
  }

  const found = (parsed.data || []).some(
    (entry) => entry?.attributes?.identifier === meta.bundleId
  );
  if (found) {
    console.log(`Bundle ID "${meta.bundleId}" is already registered.`);
    return;
  }

  console.log(`Registering Bundle ID "${meta.bundleId}" in Apple Developer...`);
  const createRes = runTool(
    'asc',
    [
      '--profile',
      opts.profile,
      'bundle-ids',
      'create',
      '--identifier',
      meta.bundleId,
      '--name',
      `${meta.productName} Desktop`,
      '--platform',
      'MAC_OS',
      '--output',
      'json',
    ],
    { env: ascEnv }
  );
  if (createRes.status === 0) {
    console.log(`Registered Bundle ID "${meta.bundleId}".`);
  } else {
    console.warn(
      `Warning: could not register Bundle ID "${meta.bundleId}" automatically (${createRes.combined}); continuing.`
    );
  }
}

function fetchCertificateContent(opts, certId, ascEnv) {
  const res = runTool(
    'asc',
    ['--profile', opts.profile, 'certificates', 'view', '--id', certId, '--output', 'json'],
    { env: ascEnv }
  );
  const parsed = parseJsonOutput(res, `asc certificates view --id ${certId}`);
  return parsed?.data?.attributes?.certificateContent || null;
}

function provisionDeveloperIdP12(opts, storeDir, env, ascEnv) {
  const defaultP12 = join(storeDir, 'developer-id-application.p12');
  const defaultPassFile = join(storeDir, 'developer-id-application.p12.pass');

  if (opts.reuseLocalP12) {
    const p12Path = resolve(repoRoot, expandHome(opts.reuseLocalP12));
    if (!existsSync(p12Path)) {
      throw new Error(`--reuse-local-p12 path does not exist: ${p12Path}`);
    }
    let password = env.APPLE_CERTIFICATE_PASSWORD?.trim();
    if (!password && existsSync(`${p12Path}.pass`)) {
      password = readFileSync(`${p12Path}.pass`, 'utf8').trim();
    }
    if (!password) {
      throw new Error(
        'Set APPLE_CERTIFICATE_PASSWORD (or provide <p12>.pass) when using --reuse-local-p12.'
      );
    }
    console.log(`Reusing local .p12 backup: ${p12Path}`);
    return { p12Path, password };
  }

  if (!opts.forceNewCert && existsSync(defaultP12) && existsSync(defaultPassFile)) {
    const password = readFileSync(defaultPassFile, 'utf8').trim();
    if (password) {
      console.log(
        `Reusing existing backup .p12 in ${storeDir} (pass --force-new-cert to create a new certificate).`
      );
      return { p12Path: defaultP12, password };
    }
  }

  const listRes = runTool(
    'asc',
    [
      '--profile',
      opts.profile,
      'certificates',
      'list',
      '--certificate-type',
      'DEVELOPER_ID_APPLICATION,DEVELOPER_ID_APPLICATION_G2',
      '--paginate',
      '--output',
      'json',
    ],
    { env: ascEnv }
  );
  if (listRes.status === 0) {
    try {
      const existing = JSON.parse(listRes.stdout)?.data || [];
      console.log(
        `Team currently has ${existing.length} Developer ID Application certificate(s) on Apple Developer.`
      );
    } catch {
      // Ignore parse failure on diagnostic count.
    }
  }

  const keyOut = join(storeDir, 'developer-id-application.key');
  const csrOut = join(storeDir, 'developer-id-application.csr');
  const cerOut = join(storeDir, 'developer-id-application.cer');
  const pemOut = join(storeDir, 'developer-id-application.pem');

  console.log('Generating RSA 2048 key + CSR and creating DEVELOPER_ID_APPLICATION certificate...');
  const createRes = runTool(
    'asc',
    [
      '--profile',
      opts.profile,
      'certificates',
      'create',
      '--certificate-type',
      'DEVELOPER_ID_APPLICATION,DEVELOPER_ID_APPLICATION_G2',
      '--generate-csr',
      '--key-out',
      keyOut,
      '--csr-out',
      csrOut,
      '--common-name',
      'ReaUI Developer ID Application',
      '--force',
      '--output',
      'json',
    ],
    { env: ascEnv }
  );
  const created = parseJsonOutput(createRes, 'asc certificates create');
  chmodSync(keyOut, 0o600);
  chmodSync(csrOut, 0o600);

  const certId = created?.data?.id;
  let certContent = created?.data?.attributes?.certificateContent;
  if (!certContent && certId) {
    certContent = fetchCertificateContent(opts, certId, ascEnv);
  }
  if (!certContent) {
    throw new Error('Apple API response did not include certificateContent.');
  }

  const trimmed = certContent.trim();
  if (trimmed.includes('-----BEGIN CERTIFICATE-----')) {
    writeFileSync(pemOut, `${trimmed}\n`, { mode: 0o600 });
    chmodSync(pemOut, 0o600);
  } else {
    const derBytes = Buffer.from(trimmed.replace(/\s+/g, ''), 'base64');
    writeFileSync(cerOut, derBytes, { mode: 0o600 });
    chmodSync(cerOut, 0o600);
    const x509Res = runTool('/usr/bin/openssl', [
      'x509',
      '-inform',
      'DER',
      '-in',
      cerOut,
      '-out',
      pemOut,
    ]);
    if (x509Res.status !== 0) {
      throw new Error(`Failed to convert certificate DER to PEM:\n${x509Res.combined}`);
    }
    chmodSync(pemOut, 0o600);
  }

  const password = randomBytes(24).toString('base64url');
  const p12Res = runTool('/usr/bin/openssl', [
    'pkcs12',
    '-export',
    '-inkey',
    keyOut,
    '-in',
    pemOut,
    '-out',
    defaultP12,
    '-passout',
    `pass:${password}`,
  ]);
  if (p12Res.status !== 0) {
    throw new Error(`Failed to export .p12 bundle via /usr/bin/openssl:\n${p12Res.combined}`);
  }
  chmodSync(defaultP12, 0o600);
  writeFileSync(defaultPassFile, `${password}\n`, { mode: 0o600 });
  chmodSync(defaultPassFile, 0o600);

  console.log(`Created and backed up Developer ID Application .p12 in ${storeDir}.`);
  return { p12Path: defaultP12, password };
}

function listValidDeveloperIdIdentities() {
  const res = runTool('security', ['find-identity', '-v', '-p', 'codesigning']);
  if (res.status !== 0) {
    throw new Error(`security find-identity failed:\n${res.combined}`);
  }
  const matches = [];
  for (const line of res.combined.split(/\r?\n/)) {
    const m = /^\s*\d+\)\s+([0-9A-Fa-f]{40})\s+"(Developer ID Application:.+)"$/.exec(line);
    if (m) matches.push({ hash: m[1].toUpperCase(), name: m[2] });
  }
  return matches;
}

function ensureDeveloperIdG2Intermediate(loginKeychain, storeDir) {
  const cerPath = join(storeDir, 'DeveloperIDG2CA.cer');
  console.log('Importing Apple Developer ID G2 Intermediate CA certificate...');
  const dl = runTool('curl', ['-fsSL', DEVELOPER_ID_G2_CA_URL, '-o', cerPath]);
  if (dl.status !== 0) {
    throw new Error(
      `Certificate was imported into Keychain, but failed to download DeveloperIDG2CA.cer:\n${dl.combined}`
    );
  }
  const imp = runTool('security', ['import', cerPath, '-k', loginKeychain]);
  if (imp.status !== 0 && !imp.combined.includes('already exists')) {
    throw new Error(`Failed to import DeveloperIDG2CA.cer into Keychain:\n${imp.combined}`);
  }
}

function importP12ToLoginKeychain(p12Path, password, storeDir) {
  const loginKeychain = join(homedir(), 'Library', 'Keychains', 'login.keychain-db');
  console.log('Importing Developer ID Application .p12 into login Keychain...');
  const imp = runTool('security', [
    'import',
    p12Path,
    '-k',
    loginKeychain,
    '-P',
    password,
    '-T',
    '/usr/bin/codesign',
    '-T',
    '/usr/bin/security',
  ]);
  if (imp.status !== 0 && !imp.combined.includes('already exists')) {
    throw new Error(`security import failed:\n${imp.combined}`);
  }

  let identities = listValidDeveloperIdIdentities();
  if (identities.length === 0) {
    const certCheck = runTool('security', [
      'find-certificate',
      '-c',
      'Developer ID Application',
      loginKeychain,
    ]);
    if (certCheck.status === 0) {
      ensureDeveloperIdG2Intermediate(loginKeychain, storeDir);
      identities = listValidDeveloperIdIdentities();
    }
  }

  if (identities.length === 0) {
    throw new Error(
      'Imported .p12 into Keychain, but no valid "Developer ID Application" signing identity is trusted.'
    );
  }

  const chosen = identities[identities.length - 1];
  console.log(`Trusted Keychain identity ready: ${chosen.name} (${chosen.hash})`);
  return chosen;
}

function writeLocalAppleEnv(identityName, creds) {
  const envPath = join(repoRoot, '.env.apple.local');
  const content = `# Auto-generated by scripts/setup-mac-signing.mjs (ignored by git)
APPLE_SIGNING_IDENTITY="${identityName}"
APPLE_API_KEY=${creds.keyId}
APPLE_API_ISSUER=${creds.issuerId}
APPLE_API_KEY_PATH="${creds.keyPath}"
`;
  writeFileSync(envPath, content, { mode: 0o600 });
  chmodSync(envPath, 0o600);
  console.log('Updated .env.apple.local (mode 0600).');
}

function syncGitHubSecrets(opts, identityName, creds, p12Path, p12Password) {
  const p12Base64 = readFileSync(p12Path).toString('base64');
  const p8Base64 = readFileSync(creds.keyPath).toString('base64');

  const secrets = [
    ['APPLE_CERTIFICATE', p12Base64],
    ['APPLE_CERTIFICATE_PASSWORD', p12Password],
    ['APPLE_SIGNING_IDENTITY', identityName],
    ['APPLE_API_KEY', creds.keyId],
    ['APPLE_API_ISSUER', creds.issuerId],
    ['APPLE_API_KEY_P8', p8Base64],
  ];

  console.log('Syncing GitHub Actions Secrets via gh secret set...');
  for (const [name, value] of secrets) {
    const args = ['secret', 'set', name];
    if (opts.repo) args.push('--repo', opts.repo);
    const res = runTool('gh', args, { input: value });
    if (res.status !== 0) {
      throw new Error(`gh secret set ${name} failed:\n${res.combined}`);
    }
    console.log(`  [OK] ${name}`);
  }
}

function main() {
  if (process.platform !== 'darwin') {
    throw new Error('scripts/setup-mac-signing.mjs can only run on macOS.');
  }

  const opts = parseArgs(process.argv.slice(2));
  const env = { ...process.env };
  loadEnvFile(join(repoRoot, '.env.apple.local'), env);

  assertTool('asc', ['--version'], 'asc (brew install asc)');
  assertTool('/usr/bin/openssl', ['version'], '/usr/bin/openssl');
  assertTool('security', ['help'], 'macOS security CLI');
  if (!opts.skipGhSecrets) {
    assertTool('gh', ['auth', 'status'], 'GitHub CLI (gh auth login)');
  }

  const keyId = (opts.keyId ?? env.APPLE_API_KEY ?? '').trim();
  const issuerId = (opts.issuerId ?? env.APPLE_API_ISSUER ?? '').trim();
  const rawKeyPath = (opts.keyPath ?? env.APPLE_API_KEY_PATH ?? '').trim();

  const missing = [];
  if (!keyId) missing.push('--key-id / APPLE_API_KEY');
  if (!issuerId) missing.push('--issuer-id / APPLE_API_ISSUER');
  if (!rawKeyPath) missing.push('--key-path / APPLE_API_KEY_PATH');
  if (missing.length > 0) {
    throw new Error(
      `Missing required API Key parameters: ${missing.join(', ')}.\n` +
        `Provide them via flags or .env.apple.local, e.g.:\n` +
        `  pnpm desktop:setup:mac:signing -- --key-path ~/Downloads/AuthKey_${keyId || 'YOUR_KEY_ID'}.p8`
    );
  }

  const keyPath = resolve(repoRoot, expandHome(rawKeyPath));
  if (!existsSync(keyPath)) {
    throw new Error(`Private key (.p8) file not found: ${keyPath}`);
  }
  const keyPem = readFileSync(keyPath, 'utf8');
  if (!keyPem.includes('-----BEGIN PRIVATE KEY-----')) {
    throw new Error(`File does not look like a valid App Store Connect .p8 key: ${keyPath}`);
  }

  const storeDir = resolve(repoRoot, expandHome(opts.storeDir));
  mkdirSync(storeDir, { recursive: true, mode: 0o700 });
  chmodSync(storeDir, 0o700);

  const ascEnv = { ...env, DO_NOT_TRACK: '1' };
  const creds = { keyId, issuerId, keyPath };
  const meta = readAppMeta();

  authenticateAsc(opts, creds, ascEnv);
  ensureBundleId(opts, meta, ascEnv);
  const { p12Path, password } = provisionDeveloperIdP12(opts, storeDir, env, ascEnv);
  const identity = importP12ToLoginKeychain(p12Path, password, storeDir);

  writeLocalAppleEnv(identity.name, creds);
  if (!opts.skipGhSecrets) {
    syncGitHubSecrets(opts, identity.name, creds, p12Path, password);
  } else {
    console.log('Skipped GitHub Actions Secrets sync (--skip-gh-secrets).');
  }

  console.log('\nRunning signing preflight verification...');
  const check = spawnSync(
    process.execPath,
    [join(repoRoot, 'scripts', 'build-mac-signed.mjs'), '--check-only'],
    { cwd: repoRoot, stdio: 'inherit' }
  );
  if (check.status !== 0) {
    throw new Error('Preflight check failed after setup.');
  }
}

try {
  main();
} catch (error) {
  console.error(`\nError: ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
