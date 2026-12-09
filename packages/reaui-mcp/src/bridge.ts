import { readFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import path from 'node:path';

export interface BridgeDiscovery {
  version: number;
  pid: number;
  port: number;
  token: string;
  mode: string;
  appVersion?: string;
  startedAt?: string;
}

export interface BridgeRpcResponse {
  ok: boolean;
  result?: unknown;
  error?: string;
}

export function bridgeDiscoveryPath(): string {
  const explicit = process.env.REAUI_BRIDGE_FILE?.trim();
  return explicit || path.join(homedir(), '.reaui', 'bridge.json');
}

function isProcessAlive(pid: number): boolean {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException)?.code === 'EPERM';
  }
}

export async function discoverLiveBridge(liveAllowed: boolean): Promise<BridgeDiscovery | null> {
  if (!liveAllowed) return null;
  let raw: string;
  try {
    raw = await readFile(bridgeDiscoveryPath(), 'utf8');
  } catch {
    return null;
  }

  let parsed: Partial<BridgeDiscovery>;
  try {
    parsed = JSON.parse(raw) as Partial<BridgeDiscovery>;
  } catch {
    return null;
  }

  if (
    parsed.version !== 1 ||
    typeof parsed.pid !== 'number' ||
    typeof parsed.port !== 'number' ||
    parsed.port <= 0 ||
    parsed.port > 65535 ||
    typeof parsed.token !== 'string' ||
    !parsed.token
  ) {
    return null;
  }

  if (!isProcessAlive(parsed.pid)) return null;

  try {
    const res = await fetch(`http://127.0.0.1:${parsed.port}/health`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${parsed.token}` },
      signal: AbortSignal.timeout(1500),
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { ok?: boolean };
    if (!body?.ok) return null;
    return parsed as BridgeDiscovery;
  } catch {
    return null;
  }
}

export async function callBridgeRpc(
  bridge: BridgeDiscovery,
  method: string,
  params: unknown = {},
): Promise<BridgeRpcResponse> {
  const res = await fetch(`http://127.0.0.1:${bridge.port}/rpc`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${bridge.token}`,
    },
    body: JSON.stringify({ method, params }),
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  try {
    const parsed = JSON.parse(text) as BridgeRpcResponse;
    if (typeof parsed.ok === 'boolean') return parsed;
  } catch {
    // fall through
  }
  return { ok: false, error: text || `Bridge 请求失败（HTTP ${res.status}）` };
}
