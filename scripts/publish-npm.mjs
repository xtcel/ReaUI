#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const DEFAULT_REGISTRY = 'https://registry.npmjs.org/';

const PACKAGES = {
  cli: {
    key: 'cli',
    name: '@xtcel/reaui-cli',
    dir: join(repoRoot, 'packages', 'reaui-cli'),
    buildScript: 'build:cli',
    requiredFiles: [
      'package/dist/reaui.mjs',
      'package/bin/reaui.mjs',
      'package/LICENSE',
      'package/package.json',
    ],
    smokeBin: 'package/bin/reaui.mjs',
  },
  mcp: {
    key: 'mcp',
    name: '@xtcel/reaui-mcp',
    dir: join(repoRoot, 'packages', 'reaui-mcp'),
    buildScript: 'build:mcp',
    requiredFiles: [
      'package/dist/reaui-mcp.mjs',
      'package/bin/reaui-mcp.mjs',
      'package/LICENSE',
      'package/package.json',
    ],
    smokeBin: 'package/bin/reaui-mcp.mjs',
  },
};

function printUsage() {
  console.log(`Usage: node scripts/publish-npm.mjs [options]

Options:
  --check-only      Verify version sync, build, tarball contents/smoke test, and npm auth without publishing
  --dry-run         Run all checks plus \`pnpm publish --dry-run\`
  --only <cli|mcp>  Publish only @xtcel/reaui-cli or @xtcel/reaui-mcp (default: cli then mcp)
  --tag <tag>       Dist-tag for pnpm publish (default: latest)
  --otp <code>      Optional 2FA OTP passed to pnpm publish
  --no-git-checks   Forward --no-git-checks to pnpm publish
  --skip-existing   Skip a package when <name>@<version> is already published on the registry
  --skip-auth       Skip NPM_TOKEN / whoami verification (only allowed with --check-only or --dry-run)
  -h, --help        Show this help message
`);
}

function parseArgs(argv) {
  const opts = {
    checkOnly: false,
    dryRun: false,
    only: null,
    tag: 'latest',
    otp: null,
    noGitChecks: false,
    skipExisting: false,
    skipAuth: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--check-only') {
      opts.checkOnly = true;
    } else if (arg === '--dry-run') {
      opts.dryRun = true;
    } else if (arg === '--no-git-checks') {
      opts.noGitChecks = true;
    } else if (arg === '--skip-existing') {
      opts.skipExisting = true;
    } else if (arg === '--skip-auth') {
      opts.skipAuth = true;
    } else if (arg === '--only') {
      opts.only = requireValue(argv, ++i, '--only');
    } else if (arg.startsWith('--only=')) {
      opts.only = arg.slice('--only='.length);
    } else if (arg === '--tag') {
      opts.tag = requireValue(argv, ++i, '--tag');
    } else if (arg.startsWith('--tag=')) {
      opts.tag = arg.slice('--tag='.length);
    } else if (arg === '--otp') {
      opts.otp = requireValue(argv, ++i, '--otp');
    } else if (arg.startsWith('--otp=')) {
      opts.otp = arg.slice('--otp='.length);
    } else if (arg === '-h' || arg === '--help') {
      printUsage();
      process.exit(0);
    } else {
      throw new Error(`未知参数：${arg}`);
    }
  }

  if (opts.only !== null && !(opts.only in PACKAGES)) {
    throw new Error(`--only 仅支持 cli 或 mcp，收到：${opts.only}`);
  }
  if (opts.skipAuth && !opts.checkOnly && !opts.dryRun) {
    throw new Error('--skip-auth 仅能与 --check-only 或 --dry-run 配合使用');
  }
  if (!opts.tag) {
    throw new Error('--tag 不能为空');
  }

  return opts;
}

function requireValue(argv, index, flag) {
  const value = argv[index];
  if (value === undefined || value === '' || value.startsWith('--')) {
    throw new Error(`参数 ${flag} 缺少值`);
  }
  return value;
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

function normalizeRegistry(raw) {
  const value = (raw || DEFAULT_REGISTRY).trim() || DEFAULT_REGISTRY;
  const url = new URL(value);
  if (!url.pathname.endsWith('/')) {
    url.pathname = `${url.pathname}/`;
  }
  return url.toString();
}

function authKeyForRegistry(registryUrl) {
  const url = new URL(registryUrl);
  const pathWithSlash = url.pathname.endsWith('/') ? url.pathname : `${url.pathname}/`;
  return `//${url.host}${pathWithSlash}:_authToken`;
}

function runCommand(cmd, args, options = {}) {
  const res = spawnSync(cmd, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    ...options,
  });
  return {
    status: res.status ?? 1,
    stdout: (res.stdout || '').trim(),
    stderr: (res.stderr || '').trim(),
    error: res.error,
  };
}

function runInherited(cmd, args, env) {
  const res = spawnSync(cmd, args, {
    cwd: repoRoot,
    env,
    stdio: 'inherit',
  });
  if (res.error) {
    throw res.error;
  }
  if (res.status !== 0) {
    throw new Error(`命令执行失败（退出码 ${res.status ?? 'unknown'}）：${cmd} ${args.join(' ')}`);
  }
}

function redact(text, secret) {
  if (!secret) return text;
  return text.split(secret).join('***');
}

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, 'utf8'));
}

function extractExportedVersion(filePath) {
  const content = readFileSync(filePath, 'utf8');
  const match = content.match(/export\s+const\s+VERSION\s*=\s*['"]([^'"]+)['"]/);
  if (!match) {
    throw new Error(`未在 ${filePath} 中找到 export const VERSION`);
  }
  return match[1];
}

function verifyPackageVersion(pkgSpec) {
  const pkgJsonPath = join(pkgSpec.dir, 'package.json');
  const pkgJson = readJson(pkgJsonPath);
  const version = pkgJson.version;

  if (!version || typeof version !== 'string') {
    throw new Error(`${pkgSpec.name} 的 package.json 缺少有效 version`);
  }

  if (pkgSpec.key === 'cli') {
    const cliVersion = extractExportedVersion(join(pkgSpec.dir, 'src', 'cli.ts'));
    if (cliVersion !== version) {
      throw new Error(
        `版本不一致：packages/reaui-cli/package.json (${version}) != src/cli.ts (${cliVersion})`,
      );
    }
  } else if (pkgSpec.key === 'mcp') {
    const mcpVersion = extractExportedVersion(join(pkgSpec.dir, 'src', 'version.ts'));
    if (mcpVersion !== version) {
      throw new Error(
        `版本不一致：packages/reaui-mcp/package.json (${version}) != src/version.ts (${mcpVersion})`,
      );
    }
    const serverJson = readJson(join(pkgSpec.dir, 'server.json'));
    if (serverJson.version !== version) {
      throw new Error(
        `版本不一致：packages/reaui-mcp/package.json (${version}) != server.json (${serverJson.version})`,
      );
    }
    const serverPkgVersion = serverJson.packages?.[0]?.version;
    if (serverPkgVersion !== version) {
      throw new Error(
        `版本不一致：packages/reaui-mcp/package.json (${version}) != server.json packages[0].version (${serverPkgVersion})`,
      );
    }
  }

  console.log(`✓ 版本一致性校验通过：${pkgSpec.name}@${version}`);
  return version;
}

function packAndSmokeTest(pkgSpec, expectedVersion, tempRoot, env) {
  const pkgTempDir = join(tempRoot, pkgSpec.key);
  const packDir = join(pkgTempDir, 'pack');
  const extractDir = join(pkgTempDir, 'extract');
  mkdirSync(packDir, { recursive: true });
  mkdirSync(extractDir, { recursive: true });

  console.log(`→ 打包并校验 tarball：${pkgSpec.name}@${expectedVersion}`);
  runInherited(
    'pnpm',
    ['--filter', pkgSpec.name, 'pack', '--pack-destination', packDir],
    env,
  );

  const tarballs = readdirSync(packDir).filter(file => file.endsWith('.tgz'));
  if (tarballs.length !== 1) {
    throw new Error(`预期生成 1 个 tarball，实际找到 ${tarballs.length} 个（${packDir}）`);
  }
  const tarballPath = join(packDir, tarballs[0]);

  const listRes = runCommand('tar', ['-tzf', tarballPath]);
  if (listRes.status !== 0) {
    throw new Error(`读取 tarball 内容失败：${listRes.stderr || listRes.stdout}`);
  }
  const entries = new Set(
    listRes.stdout
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean),
  );
  const missingFiles = pkgSpec.requiredFiles.filter(file => !entries.has(file));
  if (missingFiles.length > 0) {
    throw new Error(`${pkgSpec.name} tarball 缺少必需文件：${missingFiles.join(', ')}`);
  }

  const extractRes = runCommand('tar', ['-xzf', tarballPath, '-C', extractDir]);
  if (extractRes.status !== 0) {
    throw new Error(`解包 tarball 失败：${extractRes.stderr || extractRes.stdout}`);
  }

  if (pkgSpec.key === 'mcp') {
    const packedPkg = readJson(join(extractDir, 'package', 'package.json'));
    const cliDep = packedPkg.dependencies?.['@xtcel/reaui-cli'];
    if (!cliDep || String(cliDep).startsWith('workspace:')) {
      throw new Error(
        `@xtcel/reaui-mcp 打包后的 dependencies['@xtcel/reaui-cli'] 异常：${JSON.stringify(cliDep)}`,
      );
    }
    console.log(`  依赖解析检查：@xtcel/reaui-cli -> ${cliDep}`);
  }

  const smokeRes = runCommand(process.execPath, [join(extractDir, pkgSpec.smokeBin), '--version'], {
    cwd: extractDir,
    env,
  });
  if (smokeRes.status !== 0) {
    throw new Error(
      `${pkgSpec.name} 解包冒烟测试失败：${smokeRes.stderr || smokeRes.stdout}`,
    );
  }
  if (smokeRes.stdout !== expectedVersion) {
    throw new Error(
      `${pkgSpec.name} --version 输出不匹配：预期 ${expectedVersion}，实际 ${smokeRes.stdout}`,
    );
  }
  console.log(`✓ Tarball 校验与冒烟测试通过：${pkgSpec.name}@${smokeRes.stdout}`);
}

function isVersionPublished(pkgName, version, registry, env) {
  const res = runCommand('pnpm', ['view', '--registry', registry, `${pkgName}@${version}`, 'version'], {
    env,
  });
  if (res.status === 0 && res.stdout === version) {
    return true;
  }
  const combined = `${res.stdout}\n${res.stderr}`;
  if (
    /ERR_PNPM_FETCH_404|ERR_PNPM_PACKAGE_NOT_FOUND|E404|404 Not Found|Not Found - 404|No match(?:ing version)? found/i.test(
      combined,
    ) ||
    (res.status === 0 && res.stdout === '')
  ) {
    return false;
  }
  throw new Error(
    `查询线上版本 ${pkgName}@${version} 失败：${res.stderr || res.stdout || `exit ${res.status}`}`,
  );
}

function createTempAuthFile(registry, token) {
  const authDir = mkdtempSync(join(tmpdir(), 'reaui-npm-auth-'));
  const authFile = join(authDir, '.npmrc');
  const authKey = authKeyForRegistry(registry);
  const content = `registry=${registry}\n${authKey}=${token}\n`;
  writeFileSync(authFile, content, { mode: 0o600 });
  chmodSync(authFile, 0o600);
  return { authDir, authFile };
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const env = { ...process.env };

  loadEnvFile(join(repoRoot, '.env.local'), env);
  loadEnvFile(join(repoRoot, '.env'), env);

  const registry = normalizeRegistry(env.NPM_REGISTRY);
  const token = (env.NPM_TOKEN || env.NODE_AUTH_TOKEN || '').trim();
  const targets = opts.only ? [PACKAGES[opts.only]] : [PACKAGES.cli, PACKAGES.mcp];

  let authDir = null;
  let authFile = null;
  let authEnv = env;
  const workTempDir = mkdtempSync(join(tmpdir(), 'reaui-npm-pack-'));

  try {
    console.log(`发布源：${registry}`);
    console.log(`目标包：${targets.map(item => item.name).join(', ')}`);

    // 1. 版本一致性检查
    const versions = new Map();
    for (const pkgSpec of targets) {
      versions.set(pkgSpec.key, verifyPackageVersion(pkgSpec));
    }

    // 2. 构建产物
    for (const pkgSpec of targets) {
      console.log(`→ 构建 ${pkgSpec.name}（pnpm ${pkgSpec.buildScript}）`);
      runInherited('pnpm', [pkgSpec.buildScript], env);
    }

    // 3. 打包与解包冒烟测试
    for (const pkgSpec of targets) {
      packAndSmokeTest(pkgSpec, versions.get(pkgSpec.key), workTempDir, env);
    }

    // 4. 认证校验
    if (opts.skipAuth) {
      console.log('! 已按 --skip-auth 跳过 npm 认证检查');
    } else {
      if (!token) {
        throw new Error(
          '未检测到 NPM_TOKEN。请先执行 `cp .env.example .env`，并在 `.env` 中填入具有发布权限的 `NPM_TOKEN=...`（或通过环境变量导出）。',
        );
      }
      const tempAuth = createTempAuthFile(registry, token);
      authDir = tempAuth.authDir;
      authFile = tempAuth.authFile;

      // pnpm v12 全局 config.yaml 中的 _auth 优先级高于 --npmrc-auth-file，
      // 必须隔离全局配置并通过 pnpm_config__auth 显式注入本次 .env 的 NPM_TOKEN。
      authEnv = {
        ...env,
        XDG_CONFIG_HOME: authDir,
        pnpm_config__auth: JSON.stringify({
          [registry]: {
            '@': { authToken: token },
          },
        }),
      };

      const whoamiRes = runCommand(
        'pnpm',
        ['whoami', '--registry', registry, '--npmrc-auth-file', authFile],
        { env: authEnv },
      );
      if (whoamiRes.status !== 0) {
        const detail = redact(whoamiRes.stderr || whoamiRes.stdout, token);
        throw new Error(`npm 认证失败，请检查 .env 中的 NPM_TOKEN 是否有效：${detail}`);
      }
      console.log(`✓ 已认证 npm 账号：${whoamiRes.stdout}`);
    }

    if (opts.checkOnly) {
      console.log('✓ 预检全部通过（--check-only，未执行发布）');
      return;
    }

    // 5. 检查线上版本并发布
    for (const pkgSpec of targets) {
      const version = versions.get(pkgSpec.key);
      const existsOnline = isVersionPublished(pkgSpec.name, version, registry, authEnv);
      if (existsOnline) {
        if (opts.dryRun) {
          console.log(
            `! 提示：${pkgSpec.name}@${version} 已存在于 ${registry}（当前为 --dry-run，继续演练）`,
          );
        } else if (opts.skipExisting) {
          console.log(`→ 跳过已发布版本：${pkgSpec.name}@${version}`);
          continue;
        } else {
          throw new Error(
            `${pkgSpec.name}@${version} 已存在于 ${registry}，请先升级版本号后再发布（例如升级到下一个补丁版本）。`,
          );
        }
      }

      const publishArgs = [
        '--filter',
        pkgSpec.name,
        'publish',
        '--access',
        'public',
        '--registry',
        registry,
        '--tag',
        opts.tag,
      ];
      if (authFile) {
        publishArgs.push('--npmrc-auth-file', authFile);
      }
      if (opts.dryRun) {
        publishArgs.push('--dry-run');
      }
      if (opts.otp) {
        publishArgs.push('--otp', opts.otp);
      }
      if (opts.noGitChecks) {
        publishArgs.push('--no-git-checks');
      }

      console.log(`→ ${opts.dryRun ? 'Dry-run 发布' : '发布'}：${pkgSpec.name}@${version}`);
      const pubRes = runCommand('pnpm', publishArgs, { env: authEnv });
      if (pubRes.stdout) console.log(redact(pubRes.stdout, token));
      if (pubRes.stderr) console.error(redact(pubRes.stderr, token));
      if (pubRes.status !== 0) {
        throw new Error(
          `${pkgSpec.name}@${version} 发布失败（退出码 ${pubRes.status}）`,
        );
      }
      console.log(
        `✓ ${opts.dryRun ? 'Dry-run 完成' : '发布成功'}：${pkgSpec.name}@${version}`,
      );
    }
  } finally {
    rmSync(workTempDir, { recursive: true, force: true });
    if (authDir) {
      rmSync(authDir, { recursive: true, force: true });
    }
  }
}

try {
  main();
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
