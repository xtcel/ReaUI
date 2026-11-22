// 布局回归：AI Agent 面板必须位于右栏（与「设计 / 检查」并列），并且用户选中图层时右栏自动切回设计。
// 用原生 CDP 驱动 headless Chrome，和 verify-save-shortcut.mjs 同一套 harness。
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 9341, URL_BASE = process.env.REA_URL ?? 'http://127.0.0.1:5273/';
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = mkdtempSync(join(tmpdir(), 'rea-cdp-panel-'));
const proc = spawn(chrome, [
    '--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--no-sandbox', 'about:blank',
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function getJson(path, method = 'GET') {
    for (let i = 0; i < 40; i++) {
        try { return await (await fetch(`http://127.0.0.1:${PORT}${path}`, { method })).json(); }
        catch { await sleep(250); }
    }
    throw new Error('Chrome devtools endpoint never came up');
}
class Cdp {
    constructor(ws) { this.ws = ws; this.id = 0; this.pending = new Map();
        ws.addEventListener('message', e => { const m = JSON.parse(e.data);
            if (m.id && this.pending.has(m.id)) { this.pending.get(m.id)(m); this.pending.delete(m.id); } }); }
    send(method, params = {}) {
        const id = ++this.id;
        return new Promise(resolve => { this.pending.set(id, resolve);
            this.ws.send(JSON.stringify({ id, method, params })); });
    }
}

let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) failures++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? `: ${detail}` : ''}`); };

try {
    await getJson('/json/version');
    const page = await getJson('/json/new?about:blank', 'PUT');
    const ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
    const cdp = new Cdp(ws);
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');

    const errors = [];
    ws.addEventListener('message', event => {
        const message = JSON.parse(event.data);
        if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') errors.push(message.params.args.map(arg => arg.value ?? arg.description).join(' '));
    });

    async function evalJs(expression) {
        const r = await cdp.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
        if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
        return r.result.result.value;
    }
    const waitFor = async (expression, label, tries = 120) => {
        for (let i = 0; i < tries; i++) { if (await evalJs(expression)) return true; await sleep(100); }
        throw new Error(`timeout waiting for ${label}`);
    };
    const tabs = side => evalJs(`[...document.querySelectorAll('${side} [role=tablist] [role=tab]')].map(tab => tab.textContent.trim())`);
    const activeTab = side => evalJs(`document.querySelector('${side} [role=tablist] [role=tab][aria-selected=true]')?.textContent.trim() ?? ''`);
    const width = side => evalJs(`Math.round(document.querySelector('${side}').getBoundingClientRect().width)`);
    const visible = selector => evalJs(`!!document.querySelector('${selector}') && document.querySelector('${selector}').offsetParent !== null`);

    const stamp = Date.now();
    await cdp.send('Page.navigate', { url: `${URL_BASE}?run=${stamp}#demo` });
    await waitFor(`!!document.querySelector('.rea-shell')`, 'editor shell');
    await waitFor(`document.querySelectorAll('.rea-layer-row').length > 1`, 'layer rows');

    check('左栏只剩「图层 / 资源」', JSON.stringify(await tabs('.rea-left')) === JSON.stringify(['图层', '资源']), await tabs('.rea-left'));
    check('右栏是「Agent / 设计 / 检查」且 Agent 在第一个', JSON.stringify(await tabs('.rea-right')) === JSON.stringify(['Agent', '设计', '检查']), await tabs('.rea-right'));
    check('打开文档默认停在 Agent', await activeTab('.rea-right') === 'Agent', await activeTab('.rea-right'));
    check('Agent 面板渲染在右栏内', await evalJs(`!!document.querySelector('.rea-right .rea-agent-panel') && !document.querySelector('.rea-left .rea-agent-panel')`));
    const railWidth = await width('.rea-right');
    check('右栏默认宽度（≈320）', railWidth > 290 && railWidth < 350, `${railWidth}px`);

    await evalJs(`window.__agentNode = document.querySelector('.rea-agent-panel'); document.querySelector('.rea-left .rea-layer-row [data-layer-name]').click(); true`);
    await waitFor(`document.querySelector('.rea-right [role=tab][aria-selected=true]')?.textContent.trim() === '设计'`, 'auto switch to design');
    check('选中图层后自动切到设计', await activeTab('.rea-right') === '设计', await activeTab('.rea-right'));
    check('Agent 面板只是隐藏、没有卸载', await evalJs(`window.__agentNode === document.querySelector('.rea-agent-panel') && document.querySelector('.rea-agent-panel').offsetParent === null`));
    const designWidth = await width('.rea-right');
    check('切到设计后右栏宽度不变（≈320）', Math.abs(designWidth - railWidth) <= 1, `${designWidth}px`);
    check('设计面板显示属性字段', await visible('.rea-right .rea-property-panel'));

    await evalJs(`document.querySelector('#rea-tab-agent').click(); true`);
    await waitFor(`document.querySelector('.rea-agent-panel')?.offsetParent !== null`, 'Agent panel back');
    check('点 Agent 标签可回到会话', await activeTab('.rea-right') === 'Agent');
    check('回到 Agent 后宽度仍不变', Math.abs(await width('.rea-right') - railWidth) <= 1, `${await width('.rea-right')}px`);

    // 移动端：两侧仍是互斥抽屉，Agent 与设计共处右侧抽屉。
    await cdp.send('Emulation.setDeviceMetricsOverride', { width: 480, height: 860, deviceScaleFactor: 2, mobile: true });
    await cdp.send('Page.navigate', { url: `${URL_BASE}?run=${stamp}m#demo` });
    await waitFor(`!!document.querySelector('.rea-shell')`, 'mobile editor');
    await waitFor(`document.querySelectorAll('.rea-layer-row').length > 1`, 'mobile layer rows');
    check('移动端默认不展开抽屉', await evalJs(`document.querySelector('.rea-workspace').dataset.panel === 'none'`), await evalJs(`document.querySelector('.rea-workspace').dataset.panel`));
    await evalJs(`[...document.querySelectorAll('button[aria-label="显示 Agent 面板"]')].at(-1).click(); true`);
    await waitFor(`document.querySelector('.rea-workspace').dataset.panel === 'inspector'`, 'mobile Agent drawer');
    check('移动端 Agent 按钮打开右侧抽屉并停在 Agent', await activeTab('.rea-right') === 'Agent' && await visible('.rea-right .rea-agent-panel'));
    await evalJs(`document.querySelector('.rea-backdrop').click(); true`);
    await evalJs(`[...document.querySelectorAll('button[aria-label="显示设计面板"]')].at(-1).click(); true`);
    await waitFor(`document.querySelector('.rea-workspace').dataset.panel === 'inspector'`, 'mobile design drawer');
    check('移动端设计按钮打开设计与检查', await activeTab('.rea-right') === '设计');

    check('没有控制台错误', errors.length === 0, errors.slice(0, 3).join(' | '));
    ws.close();
} finally {
    proc.kill();
    try { rmSync(profile, { recursive: true, force: true }); } catch { /* The temp profile is disposable. */ }
}
console.log(failures ? `\n${failures} 项失败` : '\n全部通过');
process.exit(failures ? 1 : 0);
