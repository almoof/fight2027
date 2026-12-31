// node tools/shots.mjs <url> <папка> <герой> [кликов] [пауза мс]: настоящие клики в headless Chrome и кадры удара
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const [url, out, hero, clicks = 1, gap = 300] = process.argv.slice(2), exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(fs.existsSync), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shot-')), port = 9400 + Math.floor(Math.random() * 500);
const ch = spawn(exe, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${dir}`, '--window-size=1600,900', '--no-first-run', '--mute-audio', 'about:blank'], { stdio: 'ignore' }), sleep = t => new Promise(r => setTimeout(r, t));
try {
  let tab; for (let i = 0; i < 40 && !tab; i++) { await sleep(250); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find(t => t.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r); let id = 0; const wait = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) wait.get(m.id)(m.result); if (m.method === 'Runtime.exceptionThrown') console.log('ОШИБКА', m.params.exceptionDetails.exception?.description); };
  const cmd = (method, params = {}) => new Promise(r => { wait.set(++id, r); ws.send(JSON.stringify({ id, method, params })); }), ev = async e => (await cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true })).result.value;
  await cmd('Runtime.enable'); await cmd('Page.navigate', { url }); await sleep(3500);
  await ev(`document.getElementById('join').click();document.querySelector('[data-k=${hero}]').click();document.getElementById('fok').click();1`); await sleep(2500);
  // коллаж из 8 кадров правой части сцены прямо в странице
  await ev(`window.__cap=new Promise(d=>{const s=document.getElementById('c'),o=document.createElement('canvas');o.width=1600;o.height=900;const g=o.getContext('2d');let i=0;window.__go=()=>{const f=()=>{const w=s.width*.4;g.drawImage(s,s.width-w,0,w,s.height*.75,(i%4)*400,Math.floor(i/4)*450,398,448);if(++i<8)setTimeout(f,110);else d(o.toDataURL('image/jpeg',.85))};f()}});1`);
  const [x, y] = await ev(`(()=>{const r=document.getElementById('atk').getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()`); await ev('__go();1');
  for (let i = 0; i < +clicks; i++) { await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 }); await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 }); await sleep(+gap); }
  const b = await ev('__cap'); fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(path.join(out, hero + '.jpg'), Buffer.from(b.split(',')[1], 'base64')); console.log(hero, await ev(`document.getElementById('mydmg').textContent`)); await cmd('Browser.close');
} finally { ch.kill(); await sleep(600); try { fs.rmSync(dir, { recursive: true, force: true }); } catch {} process.exit(); }
