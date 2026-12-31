// node tools/page.mjs <папка> <ширинаxвысота> шаг...: "go:url" "wait:мс" "js:код" "shot:имя" "clicks:селектор:сколько:пауза" в headless Chrome
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const [out, size, ...steps] = process.argv.slice(2), [w, h] = size.split('x').map(Number), exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(fs.existsSync), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-')), port = 9900 + Math.floor(Math.random() * 900);
const ch = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, `--window-size=1600,900`, '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' }), sleep = t => new Promise(r => setTimeout(r, t));
try {
  let tab; for (let i = 0; i < 40 && !tab; i++) { await sleep(250); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(), errs = new Set(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)(m.result); if (m.method === 'Runtime.exceptionThrown') errs.add((m.params.exceptionDetails.exception?.description || '?').slice(0, 300)); };
  const cmd = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), ev = async e => { const r = await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? 'ОШИБКА ' + r.exceptionDetails.exception?.description : r.result.value; };
  await cmd('Runtime.enable'); await cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 700 }); fs.mkdirSync(out, { recursive: true });
  for (const s of steps) { const i = s.indexOf(':'), k = s.slice(0, i), v = s.slice(i + 1);
    if (k === 'go') { await cmd('Page.navigate', { url: v }); await sleep(3500); } else if (k === 'wait') await sleep(+v); else if (k === 'js') console.log(JSON.stringify(await ev(v)));
    else if (k === 'shot') fs.writeFileSync(path.join(out, v + '.jpg'), Buffer.from((await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 80 })).data, 'base64'));
    else if (k === 'clicks') { const [sel, n, gap] = v.split(':'), [x, y] = await ev(`(()=>{const r=document.querySelector('${sel}').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); for (let j = 0; j < +n; j++) { for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); await sleep(+gap); } }
  }
  console.log('ошибок на странице:', errs.size, ...errs); await cmd('Browser.close');
} finally { ch.kill(); await sleep(500); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(); }
