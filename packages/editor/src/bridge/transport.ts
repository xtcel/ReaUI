import { invoke } from '@tauri-apps/api/core';
import { isDesktop } from '../platform';
import { executeBridgeRpc } from './executor';
import type { BridgeRpcContext } from './executor';

export interface BridgeStatusInfo {
  enabled: boolean;
  running: boolean;
  port: number | null;
  discoveryPath: string;
}

export async function getBridgeStatus(): Promise<BridgeStatusInfo | null> {
  if (isDesktop()) {
    return invoke<BridgeStatusInfo>('bridge_status');
  }
  try {
    const res = await fetch('/__rea/bridge/status', { cache: 'no-store' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') ?? '';
    if (!ct.includes('application/json')) return null;
    return (await res.json()) as BridgeStatusInfo;
  } catch {
    return null;
  }
}

export async function setBridgeEnabled(enabled: boolean): Promise<BridgeStatusInfo | null> {
  if (isDesktop()) {
    return invoke<BridgeStatusInfo>('bridge_set_enabled', { enabled });
  }
  try {
    const res = await fetch('/__rea/bridge/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled }),
    });
    if (!res.ok) return null;
    return (await res.json()) as BridgeStatusInfo;
  } catch {
    return null;
  }
}

export function mcpConfigSnippet(): string {
  return JSON.stringify(
    {
      mcpServers: {
        reaui: {
          command: 'npx',
          args: ['-y', '@xtcel/reaui-mcp'],
        },
      },
    },
    null,
    2,
  );
}

export async function startBridgeClient(getContext: () => BridgeRpcContext): Promise<() => void> {
  if (isDesktop()) {
    const { listen } = await import('@tauri-apps/api/event');
    let active = true;
    const unlisten = await listen<{ id: string; method: string; params: unknown }>(
      'reaui-bridge-request',
      async event => {
        if (!active) return;
        const { id, method, params } = event.payload;
        const reply = await executeBridgeRpc(getContext(), method, params);
        await invoke('bridge_respond', {
          id,
          ok: reply.ok,
          result: reply.result ?? null,
          error: reply.error ?? null,
        }).catch(() => {});
      },
    );
    return () => {
      active = false;
      unlisten();
    };
  }

  const devStatus = await getBridgeStatus();
  if (!devStatus || typeof EventSource === 'undefined') return () => {};
  const source = new EventSource('/__rea/bridge/events');
  source.onmessage = async event => {
    try {
      const req = JSON.parse(event.data) as { id: string; method: string; params: unknown };
      const reply = await executeBridgeRpc(getContext(), req.method, req.params);
      await fetch('/__rea/bridge/respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: req.id, ...reply }),
      });
    } catch {
      /* ignore malformed SSE messages */
    }
  };
  return () => {
    source.close();
  };
}
