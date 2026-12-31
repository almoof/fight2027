// node tools/fps.mjs <url> ...: кадры в секунду в отдельном headless Chrome с временным профилем
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(fs.existsSync), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fps-')), port = 9333;
const ch = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--window-size=1600,900', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' }), sleep = t => new Promise(r => setTimeout(r, t));
try {
  let tab; for (let i = 0; i < 40 && !tab; i++) { await sleep(250); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)(m.result); };
  const cmd = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  for (const url of process.argv.slice(2)) { await cmd('Page.navigate', { url }); await sleep(5000); const r = await cmd('Runtime.evaluate', { awaitPromise: true, returnByValue: true, expression: `new Promise(d=>{let k=0,max=0,p=performance.now(),t0=p;const f=t=>{k++;max=Math.max(max,t-p);p=t;t-t0>4000?d({fps:+(k/4).toFixed(1),худший_кадр_мс:Math.round(max),js_мс:+(window.__ms||0).toFixed(1),качество:window.__q}):requestAnimationFrame(f)};requestAnimationFrame(f)})` }); console.log(url, JSON.stringify(r.result.value)); }
  await cmd('Browser.close');
} finally { ch.kill(); await sleep(700); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(); }
