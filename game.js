'use strict';
(() => {
const $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d', { alpha: false });
const TAU = Math.PI * 2, H = 900, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
let seed = 7; const srnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ───────── время ───────── */
const qs = new URLSearchParams(location.search);
let speed = +qs.get('speed') || 1;
let simBase = Date.parse(qs.get('t') || '') || Date.now(), realBase = Date.now();
let simulated = qs.has('t') || qs.has('speed');
const now = () => simulated ? simBase + (Date.now() - realBase) * speed : Date.now();
const setSim = (t, sp) => { simulated = true; simBase = t; realBase = Date.now(); speed = sp; };

/* ───────── города и пояса ───────── */
const regions = (() => { try { return new Intl.DisplayNames('ru', { type: 'region' }); } catch { return null; } })();
const country = cc => { try { return regions.of(cc.toUpperCase()); } catch { return cc.toUpperCase(); } };
const NUKES = 'us ru cn gb fr in pk kp il'.split(' ');
const GUNS = ['rifle', 'rifle', 'mg', 'mg', 'bow', 'spear', 'snow', 'grenade', 'rocket', 'rocket', 'laser', 'firework', 'cannon'];
const zoneMap = new Map();
for (const c of CITIES) {
  c.t = midnight2027(c.tz, c.lon);
  if (!zoneMap.has(c.t)) zoneMap.set(c.t, []);
  zoneMap.get(c.t).push(c);
}
const zones = [...zoneMap].map(([t, list]) => ({ t, list })).sort((a, b) => a.t - b.t); // восток → запад
const T0 = zones[0].t, TL = zones[zones.length - 1].t;
for (const z of zones) {
  z.list.sort((a, b) => b.lon - a.lon);
  z.list.forEach((c, i) => {
    c.dead = z.t + i * Math.min(450, 16000 / z.list.length);
    c.gun = GUNS[Math.floor(srnd() * GUNS.length)];
    c.nuke = NUKES.includes(c.cc);
    c.hat = srnd() < .22; c.ph = srnd() * TAU; c.state = 0; // 0 жив, 1 засасывает, 2 погиб
    c.cool = srnd() * 2; c.rec = 0; c.vx = c.ox = 0; c.k = 0;
  });
}
const LAST = Math.max(...CITIES.map(c => c.dead));
// город посетителя: тот же пояс, иначе та же полночь
const myTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const myT = midnight2027(myTz, -new Date().getTimezoneOffset() / 4);
const mine = CITIES.find(c => c.tz === myTz) || null;

/* ───────── флаги и спрайты ───────── */
const flags = {};
for (const cc of new Set(CITIES.map(c => c.cc))) {
  const im = new Image(); flags[cc] = im;
  im.onload = () => CITIES.forEach(c => { if (c.cc === cc) c.spr = null; });
  im.src = `flags/${cc}.png`;
}
const R = 18, SW = 100, SH = 84, SS = 2;
function ballSprite(c) {
  const s = canvas(SW * SS, SH * SS), x = s.getContext('2d');
  x.scale(SS, SS); x.translate(SW / 2, 42);
  x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip();
  x.fillStyle = '#8aa'; x.fillRect(-R, -R, 2 * R, 2 * R);
  const im = flags[c.cc];
  if (im.complete && im.naturalWidth) {
    const k = Math.max(2 * R / im.naturalWidth, 2 * R / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k;
    x.drawImage(im, -w / 2, -h / 2, w, h);
  }
  const sh = x.createRadialGradient(-6, -8, 3, 0, 0, R * 1.1);
  sh.addColorStop(0, '#ffffff66'); sh.addColorStop(.5, '#ffffff00'); sh.addColorStop(1, '#00000088');
  x.fillStyle = sh; x.fillRect(-R, -R, 2 * R, 2 * R); x.restore();
  x.lineWidth = c === mine ? 3 : 1.6; x.strokeStyle = c === mine ? '#ffd23c' : '#0b1220';
  x.beginPath(); x.arc(0, 0, R, 0, TAU); x.stroke();
  // злые глаза в сторону босса
  for (const ex of [4, 12]) {
    x.fillStyle = '#fff'; x.beginPath(); x.ellipse(ex, -4, 3.3, 4.3, 0, 0, TAU); x.fill(); x.lineWidth = 1; x.strokeStyle = '#111'; x.stroke();
    x.fillStyle = '#111'; x.beginPath(); x.arc(ex + 1.3, -3.6, 1.6, 0, TAU); x.fill();
  }
  x.lineWidth = 2.4; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -11); x.lineTo(6.5, -8); x.moveTo(16, -10.5); x.lineTo(10, -8); x.stroke();
  if (c.hat) {
    x.fillStyle = '#d9182b'; x.beginPath(); x.moveTo(-15, -12); x.quadraticCurveTo(-10, -34, -24, -31); x.quadraticCurveTo(2, -44, 13, -15); x.closePath(); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(-24, -30, 4.2, 0, TAU); x.fill();
    x.lineWidth = 6; x.strokeStyle = '#fff'; x.beginPath(); x.moveTo(-14, -12); x.quadraticCurveTo(0, -21, 13, -14); x.stroke();
  }
  x.font = `700 ${c.name.length > 13 ? 8 : 9.5}px "Segoe UI",system-ui,sans-serif`; x.textAlign = 'center';
  x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = '#06101ee0'; x.strokeText(c.name, 0, R + 12);
  x.fillStyle = c === mine ? '#ffd76a' : '#fff'; x.fillText(c.name, 0, R + 12);
  return s;
}
function mkGun(draw) { const s = canvas(100, 60), x = s.getContext('2d'); x.scale(2, 2); x.translate(12, 15); x.lineCap = 'round'; draw(x); x.fillStyle = '#ffe0bd'; x.strokeStyle = '#111'; x.lineWidth = 1; for (const p of [[2, 3], [13, 2]]) { x.beginPath(); x.arc(p[0], p[1], 3.2, 0, TAU); x.fill(); x.stroke(); } return s; }
const bar = (x, col, a, b, c, d) => { x.fillStyle = col; x.fillRect(a, b, c, d); };
const guns = {
  rifle: mkGun(x => { bar(x, '#5b3a1e', -7, -1, 9, 5); bar(x, '#2b3038', 0, -2, 16, 4); bar(x, '#111', 16, -1, 11, 2); bar(x, '#2b3038', 7, 2, 4, 8); }),
  mg: mkGun(x => { bar(x, '#30363f', -7, -4, 24, 8); bar(x, '#111', 17, -3, 17, 2); bar(x, '#111', 17, 1, 17, 2); bar(x, '#c79a2b', 3, 4, 7, 8); }),
  bow: mkGun(x => { x.strokeStyle = '#a0632a'; x.lineWidth = 3; x.beginPath(); x.arc(4, 0, 13, -1.3, 1.3); x.stroke(); x.strokeStyle = '#eee'; x.lineWidth = 1; x.beginPath(); x.moveTo(7, -12); x.lineTo(-3, 0); x.lineTo(7, 12); x.moveTo(-3, 0); x.lineTo(24, 0); x.stroke(); }),
  spear: mkGun(x => { bar(x, '#9a6a35', -11, -1, 36, 2.5); x.fillStyle = '#dfe8f0'; x.beginPath(); x.moveTo(25, -4); x.lineTo(36, 0); x.lineTo(25, 4); x.fill(); }),
  snow: mkGun(x => { x.fillStyle = '#fff'; x.beginPath(); x.arc(15, -3, 6, 0, TAU); x.fill(); }),
  grenade: mkGun(x => { x.fillStyle = '#3f6b34'; x.beginPath(); x.ellipse(15, -4, 5, 6, 0, 0, TAU); x.fill(); bar(x, '#ccc', 13, -12, 4, 3); }),
  rocket: mkGun(x => { bar(x, '#4e6b3b', -11, -5, 34, 8); bar(x, '#222', -11, -6, 4, 10); x.fillStyle = '#c43'; x.beginPath(); x.moveTo(23, -6); x.lineTo(33, -1); x.lineTo(23, 4); x.fill(); }),
  laser: mkGun(x => { bar(x, '#dfe7f2', -6, -4, 22, 8); bar(x, '#17d7ff', 0, -2, 12, 3); bar(x, '#8895a8', 16, -2, 9, 4); }),
  firework: mkGun(x => { bar(x, '#7b3fe0', -4, -5, 24, 9); bar(x, '#ffd23c', 2, -5, 4, 9); bar(x, '#ffd23c', 11, -5, 4, 9); }),
  cannon: mkGun(x => { bar(x, '#24272d', -8, -7, 34, 13); bar(x, '#50565f', 22, -8, 5, 15); x.fillStyle = '#6b431f'; x.beginPath(); x.arc(4, 9, 6, 0, TAU); x.fill(); }),
};
function glow(col) { const s = canvas(64, 64), x = s.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, '#fff'); q.addColorStop(.25, col); q.addColorStop(1, col + '00'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return s; }
function puff(col) { const s = canvas(64, 64), x = s.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, col + 'cc'); q.addColorStop(.6, col + '66'); q.addColorStop(1, col + '00'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return s; }
const FX = { fire: glow('#ff8a1e'), red: glow('#ff2f3f'), ice: glow('#58c8ff'), gold: glow('#ffd23c'), green: glow('#4dff88'), pink: glow('#ff5ce1'), smoke: puff('#55606f'), dark: puff('#1c212b'), snow: puff('#ffffff') };
const ADD = new Set(['fire', 'red', 'ice', 'gold', 'green', 'pink']);

/* ───────── босс: заранее отрисованное тело ───────── */
const BW = 560, BH = 700; // точка (0,0) спрайта = (-70,-660) от точки front/земля
const bossSpr = canvas(BW * 1.6, BH * 1.6);
(() => {
  const x = bossSpr.getContext('2d'); x.scale(1.6, 1.6); x.lineJoin = 'round'; x.lineCap = 'round'; seed = 99;
  const pts = [[70, 560], [28, 480], [44, 390], [8, 330], [40, 250], [20, 170], [84, 140], [90, 84], [36, 4], [138, 52], [190, 24], [232, 16], [282, 28], [330, 56], [440, 2], [386, 92], [400, 140], [468, 150], [440, 210], [524, 250], [470, 300], [548, 370], [482, 420], [532, 510], [450, 560], [380, 600], [150, 600]];
  const body = new Path2D(); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; if (!i) body.moveTo(...p); body.lineTo((p[0] + q[0]) / 2 + (srnd() - .5) * 26, (p[1] + q[1]) / 2 + (srnd() - .5) * 26); body.lineTo(...q); }); body.closePath();
  x.shadowColor = '#4bc3ff'; x.shadowBlur = 34; const gr = x.createLinearGradient(0, 0, BW, BH); gr.addColorStop(0, '#31557f'); gr.addColorStop(.4, '#14233f'); gr.addColorStop(1, '#070b16'); x.fillStyle = gr; x.fill(body); x.shadowBlur = 0;
  x.save(); x.clip(body);
  for (let i = 0; i < 130; i++) { const a = srnd() * BW, b = srnd() * 620, s = 14 + srnd() * 46; x.fillStyle = srnd() < .5 ? '#7fd0ff14' : '#00000030'; x.beginPath(); x.moveTo(a, b); x.lineTo(a + s, b + s * .3); x.lineTo(a + s * .3, b + s); x.fill(); }
  x.strokeStyle = '#ff3a2e'; x.shadowColor = '#ff3a2e'; x.shadowBlur = 12; x.lineWidth = 2.2;
  for (let i = 0; i < 15; i++) { let a = srnd() * BW, b = srnd() * 600; x.beginPath(); x.moveTo(a, b); for (let j = 0; j < 5; j++) x.lineTo(a += (srnd() - .5) * 60, b += srnd() * 32); x.stroke(); }
  x.restore(); x.shadowBlur = 0; x.strokeStyle = '#9fe0ff'; x.lineWidth = 3; x.stroke(body);
  const digit = (d, dx, dy) => {
    x.save(); x.translate(dx, dy); const p = new Path2D();
    if (d === 2) { p.moveTo(18, 54); p.bezierCurveTo(16, -10, 130, -10, 126, 58); p.bezierCurveTo(124, 100, 40, 122, 20, 176); p.lineTo(132, 176); }
    if (d === 0) p.ellipse(74, 90, 58, 84, 0, 0, TAU);
    if (d === 7) { p.moveTo(14, 12); p.lineTo(130, 12); p.lineTo(58, 178); }
    for (const [w, c] of [[52, '#03070f'], [42, '#1c86d8'], [32, '#7fd8ff'], [16, '#effbff']]) { x.lineWidth = w; x.strokeStyle = c; x.stroke(p); }
    x.restore();
  };
  digit(2, 88, 158); digit(2, 88, 378); digit(7, 278, 378); // «0» — живая пасть, рисуется в drawZero
})();

/* ───────── размеры, мир, фон ───────── */
let W = 1920, VW = 1920, scale = 1, dpr = 1, camX = 0, camUser = null, bg = null, quality = 1;
const G = 555, FIELD = 295, FOOT = 828; // верх и глубина поля боя
function resize() {
  const cw = innerWidth, ch = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2) * (quality < .6 ? .7 : 1);
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  scale = ch / H; VW = cw / scale; W = Math.max(VW, 1500);
  layout(); paintBg(); camUser = null;
}
function layout() {
  const ROWS = 8, w = zones.map(z => Math.max(.62, z.list.length / ROWS)), sum = w.reduce((a, b) => a + b, 0);
  let x = W - 190; const unit = (W - 225) / sum; seed = 31;
  zones.forEach((z, i) => {
    z.x1 = x; z.x0 = x -= w[i] * unit; z.w = w[i] * unit;
    const n = z.list.length, cols = Math.ceil(n / ROWS), shift = Math.floor(srnd() * ROWS);
    z.list.forEach((c, j) => {
      const col = Math.floor(j / ROWS), row = n < ROWS ? (shift + j * Math.max(1, Math.floor(ROWS / n)) + (i % 2)) % ROWS : j % ROWS;
      const cw = z.w / cols;
      c.x = clamp(z.x1 - (col + .5 + (row % 2 ? .22 : -.22)) * cw, 26, W - 20);
      c.y = G + 22 + row * (FIELD - 30) / (ROWS - 1) + (srnd() - .5) * 8;
      c.s = .82 + .3 * (c.y - G) / FIELD;
    });
  });
  order = [...CITIES].sort((a, b) => a.y - b.y);
}
let order = CITIES;
function paintBg() {
  const k = Math.min(scale * dpr, 2.2); bg = canvas(W * k, H * k); const x = bg.getContext('2d'); x.scale(k, k); seed = 2027;
  let q = x.createLinearGradient(0, 0, 0, G); q.addColorStop(0, '#040a1f'); q.addColorStop(.55, '#12305c'); q.addColorStop(1, '#3f6f9d'); x.fillStyle = q; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 260; i++) { x.globalAlpha = .25 + srnd() * .75; x.fillStyle = '#fff'; const s = .6 + srnd() * 1.5; x.fillRect(srnd() * W, srnd() * 420, s, s); } x.globalAlpha = 1;
  // северное сияние
  x.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 3; b++) for (let a = 0; a < W; a += 5) { const y = 190 + b * 44 + Math.sin(a / 170 + b * 2) * 40 + Math.sin(a / 61 + b) * 14, h = 120 + 50 * Math.sin(a / 37 + b), al = .1 + .07 * Math.sin(a / 90 + b * 3); q = x.createLinearGradient(0, y - h, 0, y + 24); q.addColorStop(0, 'rgba(80,60,220,0)'); q.addColorStop(.7, `rgba(${b === 1 ? '60,190,230' : '60,240,160'},${al})`); q.addColorStop(1, 'rgba(60,240,160,0)'); x.fillStyle = q; x.fillRect(a, y - h, 5, h + 24); }
  x.globalCompositeOperation = 'source-over';
  x.fillStyle = '#fff7dc'; x.shadowColor = '#fff2c0'; x.shadowBlur = 50 * k; x.beginPath(); x.arc(W * .2, 175, 38, 0, TAU); x.fill(); x.shadowBlur = 0;
  // горы
  for (const [base, amp, col, step] of [[G - 70, 170, '#294d78', 130], [G - 35, 120, '#1c3a60', 95]]) {
    const p = []; for (let a = -step; a <= W + step; a += step) p.push([a + srnd() * 40, base - amp * (.35 + srnd() * .65)], [a + step * .5, base - amp * .15 * srnd()]);
    x.fillStyle = col; x.beginPath(); x.moveTo(-200, G + 20); p.forEach(e => x.lineTo(...e)); x.lineTo(W + 200, G + 20); x.fill();
    x.fillStyle = '#d9ecff'; for (let i = 0; i < p.length; i += 2) { const [a, b] = p[i]; x.globalAlpha = .75; x.beginPath(); x.moveTo(a, b); x.lineTo(a - 18, b + 34); x.lineTo(a - 5, b + 25); x.lineTo(a + 5, b + 37); x.lineTo(a + 17, b + 26); x.fill(); } x.globalAlpha = 1;
  }
  const fir = (a, b, s, lit) => {
    x.fillStyle = '#3b2a1c'; x.fillRect(a - 3 * s, b - 8 * s, 6 * s, 10 * s);
    for (let i = 0; i < 4; i++) { const w = (30 - i * 6) * s, y = b - (8 + i * 17) * s; x.fillStyle = i % 2 ? '#134a3b' : '#0f3d33'; x.beginPath(); x.moveTo(a - w, y); x.lineTo(a, y - 30 * s); x.lineTo(a + w, y); x.fill(); x.strokeStyle = '#e8f5ff'; x.lineWidth = 2.6 * s; x.beginPath(); x.moveTo(a - w * .9, y - 2 * s); x.lineTo(a - w * .3, y - 20 * s); x.stroke(); }
    if (lit) { for (let i = 0; i < 16; i++) { const y = srnd(), w = (1 - y) * 25 * s; x.fillStyle = ['#ff4a4a', '#ffd23c', '#5ce1ff', '#ff7be5'][i % 4]; x.beginPath(); x.arc(a + (srnd() * 2 - 1) * w, b - (12 + y * 62) * s, 2.3 * s, 0, TAU); x.fill(); } x.drawImage(FX.gold, a - 15 * s, b - 104 * s, 30 * s, 30 * s); }
  };
  for (let a = 0; a < W; a += 24 + srnd() * 26) fir(a, G - 4 + srnd() * 12, .5 + srnd() * .5, false);
  for (let a = 60; a < W; a += 190 + srnd() * 90) { // домики
    const b = G + 8, w = 54 + srnd() * 20; x.fillStyle = '#4a2c22'; x.fillRect(a, b - 34, w, 36); x.fillStyle = '#eef7ff'; x.beginPath(); x.moveTo(a - 9, b - 32); x.lineTo(a + w / 2, b - 64); x.lineTo(a + w + 9, b - 32); x.fill();
    x.fillStyle = '#ffc95a'; x.shadowColor = '#ffb52e'; x.shadowBlur = 16 * k; x.fillRect(a + 8, b - 25, 12, 13); x.fillRect(a + w - 20, b - 25, 12, 13); x.shadowBlur = 0;
    fir(a + w + 34, b + 6, 1.05, true);
  }
  q = x.createLinearGradient(0, G - 6, 0, H); q.addColorStop(0, '#c9e2f7'); q.addColorStop(.3, '#9fc3e2'); q.addColorStop(1, '#5a83ad'); x.fillStyle = q; x.beginPath(); x.moveTo(0, G + 8);
  for (let a = 0; a <= W + 20; a += 20) x.lineTo(a, G + 5 + Math.sin(a / 90) * 5); x.lineTo(W, H); x.lineTo(0, H); x.fill();
  for (let i = 0; i < 90; i++) { x.fillStyle = srnd() < .5 ? '#ffffff30' : '#2f5a8520'; x.beginPath(); x.ellipse(srnd() * W, G + 25 + srnd() * 240, 30 + srnd() * 90, 3 + srnd() * 7, 0, 0, TAU); x.fill(); }
}

/* ───────── частицы и снаряды ───────── */
const parts = [], shots = [], texts = [], waves = [];
const MAXP = 750;
function part(k, x, y, vx, vy, life, size, grow = 0, grav = 0) { if (parts.length < MAXP * quality) parts.push({ k, x, y, vx, vy, life, max: life, size, grow, grav }); }
function boom(x, y, p, cols = ['fire', 'gold']) {
  const n = Math.ceil(7 * p * quality);
  for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(230, 40) * p; part(cols[i % cols.length], x, y, Math.cos(a) * v, Math.sin(a) * v, rnd(.55, .2), rnd(15, 6) * p, -10, 240); }
  part(cols[0], x, y, 0, 0, .22, 48 * p, 160 * p); if (p > .7) part('smoke', x, y, rnd(20, -20), -40, .9, 26 * p, 45);
}
function text(s, x, y, col = '#fff', size = 17) { if (texts.length < 26) texts.push({ s, x, y, col, size, life: 1 }); }
let shake = 0, flash = 0, hurt = 0, hits = 0, push = 0;
const quake = v => { if (!calm) shake = Math.min(24, Math.max(shake, v)); };
const S = { // скорость, гравитация, мощь
  rifle: [1250, 0, .25], mg: [1350, 0, .22], bow: [620, 420, .2], spear: [560, 420, .3], snow: [520, 460, .3], grenade: [430, 520, 1.1], rocket: [470, 60, 1.35], laser: [0, 0, .5], firework: [480, 160, 1.1], cannon: [600, 380, 1.2], nuke: [330, 330, 6],
};
function fire(c, type = c.gun) {
  const [v, gr, pow] = S[type], x = c.x + c.ox + 24 * c.s, y = c.y - 6, tx = front + rnd(330, 45), ty = FOOT - rnd(525, 95);
  if (tx < x + 10) return;
  c.rec = 1;
  if (type === 'laser') { shots.push({ type, x, y, tx, ty, t: 0, T: .22, pow, x0: x, y0: y }); boom(tx, ty, .5, ['green']); hit(tx, ty, .5); snd('zap'); return; }
  const T = Math.hypot(tx - x, ty - y) / v;
  shots.push({ type, x, y, x0: x, y0: y, tx, ty, t: 0, T, pow, vx: (tx - x) / T, vy: (ty - y - .5 * gr * T * T) / T, gr, px: x, py: y, sm: 0 });
  if (v > 1000) part('gold', x + 6, y, 0, 0, .07, 17); else if (pow > 1) part('smoke', x - 26, y, -60, -10, .5, 11, 30);
  snd(v > 1000 ? 'shot' : pow > 1 ? 'thump' : 'whip');
}
const NOPE = ['ИММУНИТЕТ', 'БЛОК', 'МИМО КАССЫ', 'ЩЕКОТНО'];
// Общий урон мира растёт со временем (одинаков у всех и не сбрасывается при перезагрузке), сверху живые попадания
let dealt = 0; const TOTAL = 2.027e12;
const damage = t => Math.floor(TOTAL * clamp((t - T0) / (LAST - T0), 0, 1) + dealt);
const num = n => Math.floor(n).toLocaleString('ru');
function hit(x, y, pow) {
  hits++; hurt = Math.min(1, hurt + pow * .12); if (pow > 1) push = Math.min(20, push + pow * 1.1);
  const d = pow > 1 ? rnd(9e5, 1e5) : pow * rnd(4e4, 4e3); dealt += d;
  if (Math.random() < (pow > 1 ? .3 : .045)) text(Math.random() < .15 ? NOPE[Math.floor(rnd(NOPE.length))] : '-' + num(d), x, y - 10, '#ffe27a', 15 + pow * 2);
}
function nukeHit(x, y) {
  flash = calm ? .15 : .6; quake(24); push = 34; snd('nuke'); y = FOOT - 155;
  for (let i = 0; i < 46 * quality; i++) { const a = rnd(TAU), s = rnd(1); part(i % 3 ? 'fire' : 'smoke', x + Math.cos(a) * 30, y - 230 + Math.sin(a) * 20, Math.cos(a) * 120 * s, Math.sin(a) * 60 * s - 55, rnd(2.4, 1.2), rnd(75, 40), 26); }
  for (let i = 0; i < 26 * quality; i++) part(i % 2 ? 'fire' : 'smoke', x + rnd(22, -22), y - i * 9, rnd(14, -14), -45, rnd(2, 1), 40, 16);
  waves.push({ x, y, r: 20, v: 900, life: 1, col: '255,240,190' }); const d = rnd(9e8, 3e8); dealt += d; text('-' + num(d), x, y - 330, '#ffe27a', 40); say('ЯДЕРКА НЕ ПОМОГЛА');
}

/* ───────── логика босса ───────── */
let front = 0, bossDrive = 0, attack = null, nextAtk = 3, stepPh = 0, chomp = 0, over = false, nukeCd = 6, tGlobal = 0;
function bossX(t) {
  if (t <= T0) return W + 90 - 90 * clamp(1 - (T0 - t) / 36e5, 0, 1) - 14 * (t === T0);
  for (let i = 1; i < zones.length; i++) if (t < zones[i].t) { const a = zones[i - 1], b = zones[i]; return a.x1 + (b.x1 - a.x1) * (t - a.t) / (b.t - a.t); }
  const last = zones[zones.length - 1]; return last.x1 + (60 - last.x1) * clamp((t - TL) / 15000, 0, 1);
}
const mouth = () => [front + 283, FOOT - 423 + bobY];
let bobY = 0;
function startAttack() {
  const r = Math.random(), live = CITIES.filter(c => !c.state && c.x < front && c.x > front - 520); if (!live.length) return;
  const c = live[Math.floor(rnd(live.length))];
  attack = r < .4 ? { k: 'slam', t: 0, T: 1.3 } : r < .72 ? { k: 'breath', t: 0, T: 2.2 } : { k: 'beam', t: 0, T: 1.5, a: front - 60, b: Math.max(30, c.x - 150), y: c.y };
  if (attack.k === 'breath') snd('wind');
}
function shove(x, rad, f) { for (const c of CITIES) if (!c.state) { const d = Math.abs(c.x - x); if (d < rad) { c.vx -= f * (1 - d / rad); c.k = 1; } } }
function updAttack(dt) {
  if (!attack) { if ((nextAtk -= dt) < 0) { startAttack(); nextAtk = rnd(4.5, 2); } return; }
  const a = attack, p0 = a.t / a.T; a.t += dt; const p = a.t / a.T;
  if (a.k === 'slam' && p0 < .6 && p >= .6) { const x = front - 95; quake(15); snd('boom'); waves.push({ x, y: FOOT - 35, r: 10, v: 620, life: .8, col: '150,225,255' }); boom(x, FOOT - 45, 2, ['ice', 'snow']); shove(x, 330, 260); }
  if (a.k === 'breath' && p > .12) { const [mx, my] = mouth(); for (let i = 0; i < 2; i++) part(Math.random() < .35 ? 'ice' : 'snow', mx - 50, my + rnd(20, -20), -rnd(640, 380), rnd(330, 120), rnd(1, .6), rnd(12, 4), 22); if (Math.random() < dt * 7) shove(front - rnd(420, 40), 130, 70); }
  if (a.k === 'beam' && p > .2) { a.x = a.a + (a.b - a.a) * (p - .2) / .8; if (Math.random() < dt * 24) { boom(a.x, a.y + 12, 1, ['red', 'fire']); shove(a.x, 80, 120); quake(5); snd('thump'); } }
  if (p >= 1) attack = null;
}
function kill(c, silent) {
  c.state = silent ? 2 : 1; c.dt = 0; if (silent) return;
  feed.unshift(c); renderFeed(); snd('scream');
  if (tGlobal - lastSay > (speed > 10 ? .9 : .45) || c === mine) say(c === mine ? `ТВОЙ ГОРОД ПАЛ: ${c.name.toUpperCase()}` : `${c.name.toUpperCase()}: ПОГЛОЩЕНО`);
}

/* ───────── кадр: обновление ───────── */
function update(dt, t) {
  tGlobal += dt;
  push *= Math.exp(-dt * 2.2); hurt *= Math.exp(-dt * 5); shake *= Math.exp(-dt * 5); flash *= Math.exp(-dt * 2.2); chomp = Math.max(0, chomp - dt * 3);
  const p0 = stepPh; stepPh += dt * 1.9; if (Math.floor(p0 / Math.PI) !== Math.floor(stepPh / Math.PI)) { quake(4); snd('step'); for (let i = 0; i < 7; i++) part('snow', front + rnd(330, 40), FOOT, rnd(90, -90), -rnd(80, 20), .7, 14, 30, 90); }
  bobY = -Math.abs(Math.sin(stepPh)) * 10;
  front = bossX(t) + push + Math.sin(stepPh) * 6;
  let alive = 0;
  for (const c of CITIES) {
    if (c.state === 0) {
      if (t >= c.dead) { kill(c, t - c.dead > 30000 * speed); continue; }
      alive++;
      const d = Math.max(0, front - c.x) / W;
      c.vx += (-c.ox * 26 - c.vx * 6) * dt; c.ox += c.vx * dt; c.rec = Math.max(0, c.rec - dt * 7); c.k = Math.max(0, c.k - dt * 1.6);
      if ((c.cool -= dt) < 0) {
        const heavy = S[c.gun][2] > 1, rate = c.gun === 'mg' ? .13 : c.gun === 'rifle' ? .2 : heavy ? 2.6 : 1.5;
        c.burst = (c.burst || 0) + 1; c.cool = rate * rnd(1.4, .7) * (heavy ? 1 + d * 2 : 1);
        if ((c.gun === 'mg' || c.gun === 'rifle') && c.burst > 5) { c.burst = 0; c.cool = rnd(1.6, .5) + d * 6; }
        if (shots.length < 230 * quality && c.x < front - 10) fire(c);
      }
    } else if (c.state === 1) {
      c.dt += dt / 1.15; if (c.dt >= 1) { c.state = 2; chomp = 1; const [mx, my] = mouth(); boom(mx, my, .9, ['ice', 'red']); boom(c.x, c.y, .7, ['snow', 'ice']); quake(6); snd('chomp'); }
      else if (Math.random() < .5) part('ice', c.cx || c.x, c.cy || c.y, 0, 0, .4, 14, -10);
    }
  }
  updAttack(dt);
  if ((nukeCd -= dt) < 0) { nukeCd = rnd(20, 12); const n = CITIES.filter(c => c.nuke && !c.state && c.x < front - 200); if (n.length) { const c = n[Math.floor(rnd(n.length))]; fire(c, 'nuke'); text('☢ ' + c.name, c.x, c.y - 40, '#b6ff5c', 20); } }
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t += dt; if (s.type !== 'laser') { s.px = s.x; s.py = s.y; s.x = s.x0 + s.vx * s.t; s.y = s.y0 + s.vy * s.t + .5 * s.gr * s.t * s.t; if (s.pow > 1.2 && (s.sm -= dt) < 0) { s.sm = .045 / quality; part(s.type === 'firework' ? 'pink' : 'smoke', s.x, s.y, 0, 0, .55, 8, 18); part('fire', s.x, s.y, 0, 0, .15, 11); } }
    if (s.t >= s.T) {
      shots[i] = shots[shots.length - 1]; shots.pop();
      if (s.type === 'nuke') nukeHit(s.tx, s.ty); else if (s.type !== 'laser') { boom(s.tx, s.ty, s.pow, s.type === 'firework' ? ['pink', 'gold', 'green'] : s.type === 'snow' ? ['snow'] : ['fire', 'gold']); hit(s.tx, s.ty, s.pow); if (s.pow > 1) snd('boom'); }
    }
  }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if ((p.life -= dt) <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.size = Math.max(1, p.size + p.grow * dt); }
  for (let i = texts.length - 1; i >= 0; i--) { const p = texts[i]; p.y -= 42 * dt; if ((p.life -= dt * .8) <= 0) texts.splice(i, 1); }
  for (let i = waves.length - 1; i >= 0; i--) { const p = waves[i]; p.r += p.v * dt; if ((p.life -= dt * 1.3) <= 0) waves.splice(i, 1); }
  if (!alive && t > LAST + 3500 * Math.min(speed, 30) && !over) { over = true; const real = !simulated; $('dtext').textContent = `2027 поглотил все ${CITIES.length} городов планеты. Нанесено урона: ${num(damage(t))}. HP босса: 100%. ` + (real || Date.now() > LAST ? 'С Новым годом. Дальше придётся жить внутри него.' : 'Но это только повтор: в реальности кто-то ещё держится.'); $('death').classList.add('on'); snd('nuke'); }
  return alive;
}

/* ───────── кадр: рисование ───────── */
function limb(x1, y1, x2, y2, x3, y3, w) { g.lineJoin = g.lineCap = 'round'; for (const [k, c] of [[w + 6, '#8fd8ff'], [w, '#142440'], [w * .35, '#2c4c78']]) { g.lineWidth = k; g.strokeStyle = c; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.stroke(); } }
function claw(x, y, a, s = 1) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = '#e6f8ff'; g.strokeStyle = '#2b6ea8'; g.lineWidth = 2; for (const k of [-.55, -.1, .35]) { g.save(); g.rotate(k); g.beginPath(); g.moveTo(8, -10); g.quadraticCurveTo(44, -10, 60, 8); g.quadraticCurveTo(34, 8, 8, 10); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.restore(); }
function drawBoss() {
  const x = front - 70, y = FOOT - 660 + bobY, s = Math.sin(stepPh), cc = Math.cos(stepPh), foot = FOOT + 5;
  g.fillStyle = '#02081855'; g.beginPath(); g.ellipse(front + 200, foot + 8, 270, 26, 0, 0, TAU); g.fill();
  // дальняя рука и ноги
  limb(x + 440, y + 260, x + 520, y + 380 + s * 14, x + 490, y + 500, 46); claw(x + 490, y + 505, 1.9);
  for (const [bx, k, c] of [[330, -s, -cc], [165, s, cc]]) { const lift = Math.max(0, c) * 34, fx = x + bx + k * 34; limb(x + bx + 10, y + 560, x + bx - 28 + k * 18, y + 610 - lift * .5, fx, foot - 14 - lift, 74); g.fillStyle = '#dff5ff'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(fx - 42 + i * 24, foot - 24 - lift); g.lineTo(fx - 66 + i * 24, foot + 8 - lift); g.lineTo(fx - 22 + i * 24, foot + 4 - lift); g.fill(); } }
  g.drawImage(bossSpr, x, y, BW, BH);
  // пасть-ноль
  const open = attack && attack.k === 'breath' ? 1 : chomp > 0 ? Math.abs(Math.sin(chomp * 9)) : .72 + .2 * Math.sin(tGlobal * 3), [mx, my] = mouth();
  g.save(); g.translate(x + 353, my); drawZero(open); g.restore();
  // глаз-часы с местным временем посетителя
  const ex = x + 235, ey = y + 92, d = new Date(now()), m = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() % 12 + m / 60;
  g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55 + .25 * Math.sin(tGlobal * 5) + (attack && attack.k === 'beam' ? .3 : 0); g.drawImage(FX.red, ex - 120, ey - 120, 240, 240); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#fff3e6'; g.strokeStyle = '#300'; g.lineWidth = 7; g.beginPath(); g.arc(ex, ey, 54, 0, TAU); g.fill(); g.stroke();
  g.fillStyle = '#e3122b'; g.beginPath(); g.arc(ex - 6, ey, 23, 0, TAU); g.fill(); g.fillStyle = '#160004'; g.beginPath(); g.ellipse(ex - 8, ey, 7, 20, 0, 0, TAU); g.fill();
  g.strokeStyle = '#300'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.moveTo(ex + Math.sin(a) * 42, ey - Math.cos(a) * 42); g.lineTo(ex + Math.sin(a) * 49, ey - Math.cos(a) * 49); } g.stroke();
  for (const [a, l, w] of [[h * TAU / 12, 27, 7], [m * TAU / 60, 42, 4.5]]) { g.lineCap = 'round'; g.lineWidth = w; g.strokeStyle = '#111'; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.sin(a) * l, ey - Math.cos(a) * l); g.stroke(); }
  g.fillStyle = '#0c1830'; g.strokeStyle = '#8fd8ff'; g.lineWidth = 3; g.beginPath(); g.moveTo(ex - 78, ey - 44); g.lineTo(ex, ey - 24); g.lineTo(ex + 74, ey - 56); g.lineTo(ex + 40, ey - 78); g.lineTo(ex - 50, ey - 76); g.closePath(); g.fill(); g.stroke();
  // передняя рука
  let hx = x - 30 + s * 16, hy = y + 470 + cc * 12, el = [x - 20, y + 350];
  if (attack && attack.k === 'slam') { const p = attack.t / attack.T, up = clamp(p / .45, 0, 1), dn = clamp((p - .48) / .12, 0, 1), bk = clamp((p - .75) / .25, 0, 1); let ty = y + 470 - up * 480 + dn * 610; ty += (hy - ty) * bk; const tx = x - 30 - up * 10 - dn * 15; hx = tx + (hx - tx) * bk; hy = ty; el = [x - 25 - up * 25, y + 350 - up * 190 + dn * 180 * (1 - bk)]; }
  limb(x + 60, y + 255, el[0], el[1], hx, hy, 50); claw(hx, hy, 2.3, 1.15);
  if (attack && attack.k === 'beam' && attack.x) { g.globalCompositeOperation = 'lighter'; for (const [w, c] of [[26, '#ff203040'], [12, '#ff4050aa'], [4, '#ffffff']]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(ex - 8, ey); g.lineTo(attack.x, attack.y + 12); g.stroke(); } g.globalCompositeOperation = 'source-over'; }
  if (hurt > .25) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(.3, hurt * .22); g.drawImage(bossSpr, x, y, BW, BH); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
}
function drawZero(open) {
  const ry = 84, rx = 58;
  g.fillStyle = '#1b0006'; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill();
  g.globalCompositeOperation = 'lighter'; g.drawImage(FX.red, -46, -56, 92, 112); g.globalCompositeOperation = 'source-over';
  const gap = 8 + open * 40; g.fillStyle = '#f4fcff'; g.strokeStyle = '#4b7ea8'; g.lineWidth = 1.5;
  for (const sg of [-1, 1]) for (let i = -2; i <= 2; i++) { const e = i * 17, b = sg * Math.sqrt(1 - (e / rx) ** 2) * ry * .9; g.beginPath(); g.moveTo(e - 9, b); g.lineTo(e, sg * gap * .55); g.lineTo(e + 9, b); g.closePath(); g.fill(); g.stroke(); }
  for (const [w, c] of [[52, '#03070f'], [42, '#1c86d8'], [32, '#7fd8ff'], [16, '#effbff']]) { g.lineWidth = w * .8; g.strokeStyle = c; g.beginPath(); g.ellipse(0, 0, rx + 5, ry + 3, 0, 0, TAU); g.stroke(); }
}
function drawCity(c) {
  if (!c.spr) c.spr = ballSprite(c);
  if (c.state === 1) {
    const [mx, my] = mouth(), p = c.dt, e = p * p, x = c.x + (mx + 0 - c.x) * e, y = c.y + (my - c.y) * e - Math.sin(p * Math.PI) * 90, s = c.s * (1 - e * .75); c.cx = x; c.cy = y;
    g.save(); g.translate(x, y); g.rotate(p * p * 14); g.scale(s, s); g.drawImage(c.spr, -SW / 2, -42, SW, SH); g.restore(); return;
  }
  const near = clamp(1 - (front - c.x) / 420, 0, 1), hop = Math.abs(Math.sin(tGlobal * (4 + near * 6) + c.ph)) * (3 + near * 6) + c.k * 16, x = c.x + c.ox + Math.sin(tGlobal * 1.3 + c.ph) * 4 + (near > .6 ? rnd(1.6, -1.6) : 0), y = c.y - hop, s = c.s;
  g.fillStyle = '#0a1a3344'; g.beginPath(); g.ellipse(x, c.y + R * s, 15 * s, 4 * s, 0, 0, TAU); g.fill();
  g.drawImage(c.spr, x - SW / 2 * s, y - 42 * s, SW * s, SH * s);
  g.save(); g.translate(x + (7 - c.rec * 6) * s, y + 7 * s); g.scale(s, s); g.rotate(-.18 - c.rec * .14 - clamp(.25 - (front - c.x) / 1600, 0, .25)); g.drawImage(guns[c.gun], -12, -15, 50, 30); g.restore();
}
function drawGrave(c) {
  if (!c.spr) c.spr = ballSprite(c); const s = c.s;
  g.save(); g.translate(c.x, c.y + 10); g.scale(s, s); g.fillStyle = '#5c7391'; g.strokeStyle = '#1b2c44'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-10, 9); g.lineTo(-10, -9); g.arc(0, -9, 10, Math.PI, 0); g.lineTo(10, 9); g.closePath(); g.fill(); g.stroke();
  const im = flags[c.cc]; g.globalAlpha = .75; if (im.complete && im.naturalWidth) g.drawImage(im, -6.5, -11, 13, 9); g.globalAlpha = 1; g.fillStyle = '#e4f3ff'; g.beginPath(); g.ellipse(0, 10, 15, 4, 0, 0, TAU); g.fill(); g.restore();
}
const COL = { rifle: '#ffe27a', mg: '#ffb84d' };
function drawShots() {
  g.lineCap = 'round';
  for (const s of shots) {
    if (s.type === 'laser') { g.globalAlpha = 1 - s.t / s.T; g.strokeStyle = '#4dff88'; g.lineWidth = 5; g.beginPath(); g.moveTo(s.x0, s.y0); g.lineTo(s.tx, s.ty); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1; continue; }
    if (COL[s.type]) { const k = .022; g.strokeStyle = COL[s.type]; g.lineWidth = 2.6; g.beginPath(); g.moveTo(s.x - s.vx * k, s.y - s.vy * k); g.lineTo(s.x, s.y); g.stroke(); continue; }
    g.save(); g.translate(s.x, s.y); g.rotate(s.type === 'grenade' ? s.t * 12 : Math.atan2(s.vy + s.gr * s.t, s.vx));
    switch (s.type) {
      case 'bow': bar(g, '#d9b27a', -18, -1, 24, 2); bar(g, '#fff', -20, -3, 6, 6); bar(g, '#dfe8f0', 5, -2.5, 6, 5); break;
      case 'spear': bar(g, '#b07a3f', -28, -1.5, 38, 3); g.fillStyle = '#eef6ff'; g.beginPath(); g.moveTo(9, -5); g.lineTo(23, 0); g.lineTo(9, 5); g.fill(); break;
      case 'snow': g.fillStyle = '#fff'; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); break;
      case 'grenade': g.fillStyle = '#4f8741'; g.beginPath(); g.ellipse(0, 0, 7, 5, 0, 0, TAU); g.fill(); bar(g, '#ddd', 6, -2, 4, 4); break;
      case 'cannon': g.fillStyle = '#15181d'; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); break;
      case 'firework': bar(g, '#ff5ce1', -10, -4, 18, 8); bar(g, '#ffd23c', -3, -4, 5, 8); break;
      default: { const k = s.type === 'nuke' ? 2.3 : 1; g.scale(k, k); bar(g, k > 1 ? '#5b6b3c' : '#e8edf2', -14, -4, 24, 8); g.fillStyle = k > 1 ? '#ffd23c' : '#e33'; g.beginPath(); g.moveTo(10, -4); g.lineTo(20, 0); g.lineTo(10, 4); g.fill(); g.beginPath(); g.moveTo(-14, -9); g.lineTo(-5, 0); g.lineTo(-14, 9); g.fill(); }
    }
    g.restore();
  }
}
const flakes = Array.from({ length: 150 }, () => [Math.random(), Math.random(), rnd(3.4, 1), rnd(1, .4)]);
const lights = ['#ff4a4a', '#ffd23c', '#5ce1ff', '#7dff8a', '#ff7be5'];
function draw() {
  const k = scale * dpr, target = clamp(front - VW * (VW < 900 ? .52 : .62), 0, W - VW);
  camX += ((camUser ?? target) - camX) * .12; const sx = shake * rnd(1, -1), sy = shake * rnd(1, -1);
  g.setTransform(k, 0, 0, k, (-camX + sx) * k, sy * k);
  g.drawImage(bg, -4, -4, W + 8, H + 8);
  // гирлянда над полем
  for (let i = 0; i * 34 < W; i++) { const x = i * 34, y = G - 120 + 22 * Math.abs(Math.sin(x / 210 * Math.PI)) * -1 + 40; if (x > front + 40) break; g.globalAlpha = .45 + .55 * Math.max(0, Math.sin(tGlobal * 3 + i * 1.7)); g.fillStyle = lights[i % 5]; g.beginPath(); g.arc(x, y, 3.2, 0, TAU); g.fill(); } g.globalAlpha = 1;
  // захваченная зима позади босса
  const q = g.createLinearGradient(front - 120, 0, front + 260, 0); q.addColorStop(0, '#030a1c00'); q.addColorStop(1, '#030a1cb0'); g.fillStyle = q; g.fillRect(front - 120, -30, W - front + 180, H + 60);
  const L = camX - 60, Rr = camX + VW + 60, vis = c => c.x > L && c.x < Rr;
  for (const c of order) if (c.state === 2 && vis(c)) drawGrave(c);
  if (front - 200 < Rr) drawBoss();
  for (const c of order) if (c.state === 0 && vis(c)) drawCity(c);
  for (const c of order) if (c.state === 1) drawCity(c);
  drawShots();
  for (const w of waves) { g.strokeStyle = `rgba(${w.col},${w.life * .8})`; g.lineWidth = 14 * w.life + 1; g.beginPath(); g.ellipse(w.x, w.y, w.r, w.r * .28, 0, 0, TAU); g.stroke(); }
  for (const p of parts) if (!ADD.has(p.k)) { g.globalAlpha = Math.min(1, p.life / p.max * 1.4) * .8; g.drawImage(FX[p.k], p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); }
  g.globalCompositeOperation = 'lighter';
  for (const p of parts) if (ADD.has(p.k)) { g.globalAlpha = Math.min(1, p.life / p.max * 1.4); g.drawImage(FX[p.k], p.x - p.size, p.y - p.size, p.size * 2, p.size * 2); }
  g.globalCompositeOperation = 'source-over'; g.textAlign = 'center'; g.lineJoin = 'round';
  for (const p of texts) { g.globalAlpha = Math.min(1, p.life * 2); g.font = `900 ${p.size}px "Segoe UI",system-ui,sans-serif`; g.lineWidth = 4; g.strokeStyle = '#300810'; g.strokeText(p.s, p.x, p.y); g.fillStyle = p.col; g.fillText(p.s, p.x, p.y); } g.globalAlpha = 1;
  // метель, экранные координаты
  g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#fff';
  const n = Math.floor(150 * quality); g.beginPath(); for (let i = 0; i < n; i++) { const f = flakes[i], x = (((f[0] * VW - tGlobal * 130 * f[3] - camX * .3) % VW) + VW) % VW, y = (f[1] * H + tGlobal * 90 * f[3]) % H; g.moveTo(x + f[2], y); g.arc(x, y, f[2], 0, TAU); } g.globalAlpha = .7; g.fill(); g.globalAlpha = 1;
  if (flash > .01) { g.fillStyle = `rgba(255,250,225,${flash})`; g.fillRect(0, 0, VW, H); }
}

/* ───────── интерфейс ───────── */
const pad = n => String(n).padStart(2, '0'), left = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
const set = (id, s) => { const e = $(id); if (e._s !== s) e.textContent = e._s = s; };
const feed = []; let lastSay = -9;
function renderFeed() { feed.length = Math.min(feed.length, 5); $('feed').replaceChildren(...feed.map((c, i) => { const d = document.createElement('div'); d.textContent = `☠ ${c.name}, ${country(c.cc)}`; d.style.opacity = 1 - i * .17; if (i) d.style.animation = 'none'; return d; })); }
function say(s) { lastSay = tGlobal; const e = $('toast'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
function hud(alive, t) {
  const d = new Date(t); set('clock', d.toLocaleTimeString('ru')); set('date', d.toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' }));
  set('alive', `Живы: ${alive} из ${CITIES.length}`);
  const z = zones.find(z => z.t > t); set('next', z ? `Следующие через ${left(z.t - t)}: ${z.list.slice(0, 3).map(c => c.name).join(', ')}${z.list.length > 3 ? ` и ещё ${z.list.length - 3}` : ''}` : 'Больше никого не осталось');
  set('mine', t < myT ? `До твоего поглощения: ${left(myT - t)}` : 'Тебя 2027 уже поглотил');
  set('dmg', `Нанесено урона: ${num(damage(t))}`);
}
const pointer = { down: false, x: 0, cam: 0 };
cv.addEventListener('pointerdown', e => { pointer.down = true; pointer.x = e.clientX; pointer.cam = camX; cv.setPointerCapture(e.pointerId); tip(e); });
cv.addEventListener('pointermove', e => { if (pointer.down && W > VW) camUser = clamp(pointer.cam - (e.clientX - pointer.x) / scale, 0, W - VW); tip(e); });
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => pointer.down = false);
cv.addEventListener('pointerleave', () => $('tip').style.display = 'none');
function tip(e) {
  const x = e.clientX / scale + camX, y = e.clientY / scale; let best = null, bd = 28;
  for (const c of CITIES) if (c.state !== 1) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c; } }
  const el = $('tip'); if (!best) { el.style.display = 'none'; return; }
  el.textContent = `${best.name}, ${country(best.cc)}: ` + (best.state ? 'поглощён' : `продержится ещё ${left(best.t - now())}`); el.style.display = 'block';
  el.style.left = clamp(e.clientX + 14, 4, innerWidth - el.offsetWidth - 4) + 'px'; el.style.top = Math.max(4, e.clientY - 44) + 'px';
}
function reset() { for (const c of CITIES) { c.state = 0; c.ox = c.vx = 0; } shots.length = parts.length = texts.length = waves.length = feed.length = 0; renderFeed(); hits = 0; dealt = 0; over = false; attack = null; camUser = null; $('death').classList.remove('on'); }
$('replay').onclick = () => { reset(); setSim(T0 - 36e5, (LAST - T0 + 36e5) / 60000); $('live').hidden = false; };
$('live').onclick = () => { reset(); simulated = false; speed = 1; $('live').hidden = true; };
if (simulated) $('live').hidden = false;

/* ───────── звук ───────── */
let ac = null, out, noise, sndOn = false; const lastS = {};
const GAP = { shot: .07, whip: .15, thump: .12, boom: .13, zap: .15, step: .3, scream: .15, chomp: .15, nuke: 2, wind: 1 };
$('snd').onclick = () => {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); const cp = ac.createDynamicsCompressor(); out.connect(cp).connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  sndOn = !sndOn; sndOn ? ac.resume() : ac.suspend(); out.gain.value = .5; $('snd').textContent = sndOn ? 'Выключить звук' : 'Включить звук';
};
function nz(f0, f1, len, vol) { const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain(); s.buffer = noise; f.type = 'lowpass'; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(v).connect(out); s.start(t, Math.random()); s.stop(t + len); }
function tone(type, f0, f1, len, vol) { const t = ac.currentTime, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v).connect(out); o.start(t); o.stop(t + len); }
function snd(n) {
  if (!sndOn || ac.currentTime - (lastS[n] ?? -9) < GAP[n]) return; lastS[n] = ac.currentTime;
  if (n === 'shot') nz(4200, 700, .07, .16); else if (n === 'whip') nz(1800, 500, .12, .08); else if (n === 'thump') nz(700, 90, .25, .3); else if (n === 'boom') nz(900, 50, .6, .5);
  else if (n === 'zap') tone('sawtooth', 1500, 250, .16, .06); else if (n === 'step') { tone('sine', 75, 30, .35, .7); nz(180, 50, .3, .35); } else if (n === 'scream') tone('square', 900, 180, .8, .06);
  else if (n === 'chomp') { nz(1400, 100, .22, .5); tone('sawtooth', 110, 45, .4, .3); } else if (n === 'nuke') { nz(2200, 35, 1.9, .9); tone('sine', 65, 22, 1.9, .9); } else if (n === 'wind') nz(2600, 300, 1.8, .3);
}

/* ───────── цикл ───────── */
let prev = performance.now(), fpsT = 0, fpsN = 0, hudT = 0;
function frame(ts) {
  const raw = (ts - prev) / 1000; prev = ts; const dt = Math.min(.05, Math.max(0, raw)), t = now(), alive = update(dt, t);
  draw();
  if (ts - hudT > 100) { hudT = ts; hud(alive, t); if (!calm) $('bar').style.transform = `translate(${rnd(hurt, -hurt) * 5}px,${rnd(hurt, -hurt) * 3}px)`; }
  // автокачество: если кадры медленные, меньше частиц, затем ниже разрешение
  if (raw < .25) { fpsT += raw; fpsN++; } if (fpsT > 2) { const f = fpsN / fpsT; window.__fps = f; fpsT = fpsN = 0; if (f < 45 && quality > .4) { const was = quality; quality -= .2; if (was >= .6 && quality < .6) resize(); } }
  requestAnimationFrame(frame);
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); });
resize(); front = bossX(now()); camX = clamp(front - VW * .6, 0, W - VW); requestAnimationFrame(frame);
})();
