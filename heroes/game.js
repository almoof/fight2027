'use strict';
(() => {
const $ = id => document.getElementById(id);
const cv = $('c'), g = cv.getContext('2d', { alpha: false });
const TAU = Math.PI * 2, H = 900, rnd = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const pick = a => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };
let seed = 7; const srnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sj = a => (srnd() - .5) * 2 * a;
const C = { navy: '#1b2447', ink: '#141a35', blue: '#33457a', ice: '#8fb0c4', cream: '#f4e7c8', maroon: '#6d2438', wine: '#491629', red: '#c8442f', orange: '#e2743b', mustard: '#e8ac35', green: '#7f9f72', pine: '#355f56', teal: '#5f8c80', plum: '#7d3c6c', purple: '#4b3d78', wood: '#8d5a3a' };
const SHOW = '"Dela Gothic One","Arial Black",sans-serif';

/* ───────── время ───────── */
const qs = new URLSearchParams(location.search);
let speed = +qs.get('speed') || 1;
let simBase = Date.parse(qs.get('t') || '') || Date.now(), realBase = Date.now();
let simulated = qs.has('t') || qs.has('speed');
let wonT = null; // момент, когда босса добили: дальше время в игре стоит
const now = () => wonT !== null ? wonT : simulated ? simBase + (Date.now() - realBase) * speed : Date.now();
const setSim = (t, sp) => { simulated = true; simBase = t; realBase = Date.now(); speed = sp; wonT = null; };

/* ───────── города и пояса ───────── */
const regions = (() => { try { return new Intl.DisplayNames('ru', { type: 'region' }); } catch { return null; } })();
const country = cc => { try { return regions.of(cc.toUpperCase()); } catch { return cc.toUpperCase(); } };
const NUKES = 'us ru cn gb fr in pk kp il'.split(' ');
const GUNS = ['rifle', 'rifle', 'mg', 'mg', 'bow', 'spear', 'snow', 'grenade', 'rocket', 'rocket', 'laser', 'firework', 'cannon'];
const zoneMap = new Map();
for (const c of CITIES) { c.t = midnight2027(c.tz, c.lon); if (!zoneMap.has(c.t)) zoneMap.set(c.t, []); zoneMap.get(c.t).push(c); }
const zones = [...zoneMap].map(([t, list]) => ({ t, list })).sort((a, b) => a.t - b.t); // восток → запад
const T0 = zones[0].t, TL = zones[zones.length - 1].t;
let cid = 0;
for (const z of zones) {
  z.list.sort((a, b) => b.lon - a.lon);
  z.list.forEach((c, i) => {
    c.dead = z.t + i * Math.min(450, 16000 / z.list.length); c.id = ++cid;
    c.gun = GUNS[Math.floor(srnd() * GUNS.length)]; c.nuke = NUKES.includes(c.cc);
    c.hat = srnd() < .2; c.ph = srnd() * TAU; c.state = 0; // 0 жив, 1 засасывает, 2 погиб
    c.cool = srnd() * 2; c.rec = c.vx = c.ox = c.k = 0;
  });
}
const LAST = Math.max(...CITIES.map(c => c.dead));
const myTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
const myT = midnight2027(myTz, -new Date().getTimezoneOffset() / 4);
const mine = CITIES.find(c => c.tz === myTz) || null;

/* ───────── бумага ───────── */
const grain = (() => { // крапинки и волокна картона
  const s = canvas(320, 320), x = s.getContext('2d');
  for (let i = 0; i < 2600; i++) { x.fillStyle = srnd() < .5 ? `rgba(40,20,20,${srnd() * .13})` : `rgba(255,245,220,${srnd() * .15})`; const r = .6 + srnd() * 1.5; x.fillRect(srnd() * 320, srnd() * 320, r, r); }
  x.lineWidth = .8; for (let i = 0; i < 75; i++) { x.strokeStyle = srnd() < .6 ? 'rgba(255,245,220,.17)' : 'rgba(40,20,20,.12)'; const a = srnd() * TAU; x.beginPath(); x.arc(20 + srnd() * 280, 20 + srnd() * 280, 4 + srnd() * 11, a, a + 1 + srnd() * 1.6); x.stroke(); }
  return s;
})();
document.documentElement.style.setProperty('--grain', `url(${grain.toDataURL()})`);
const grainOver = (x, w, h, k = 1) => { x.save(); x.setTransform(k, 0, 0, k, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = x.createPattern(grain, 'repeat'); x.fillRect(0, 0, w, h); x.restore(); };
const poly = (x, p, fill) => { x.beginPath(); p.forEach((e, i) => i ? x.lineTo(e[0], e[1]) : x.moveTo(e[0], e[1])); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } };
const disc = (cx, cy, rx, ry = rx, n = 20, j = .03) => Array.from({ length: n }, (_, i) => { const a = i * TAU / n, k = 1 + sj(j); return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; });
const star = (n, R, r, j = .12) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n + sj(.08), k = (i % 2 ? r : R) * (1 + sj(j)); return [Math.cos(a) * k, Math.sin(a) * k]; });
// Готовый неизменяемый рисунок: видеокарта хранит его как текстуру и не загружает заново каждый кадр
const freeze = c => { try { const o = new OffscreenCanvas(c.width, c.height); o.getContext('2d').drawImage(c, 0, 0); return o.transferToImageBitmap(); } catch { return c; } };
// Наклейка: рисунок, кремовый срез картона по контуру, зерно и мягкая тень
function mk(w, h, draw, { rim = 2.2, rc = C.cream, ss = 2, sh = 3 } = {}) {
  const W2 = w * ss, H2 = h * ss, a = canvas(W2, H2), x = a.getContext('2d'); x.scale(ss, ss); x.translate(w / 2, h / 2); x.lineCap = 'butt'; draw(x);
  const o = canvas(W2, H2), y = o.getContext('2d');
  if (rim) { const t = canvas(W2, H2), q = t.getContext('2d'); q.drawImage(a, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = rc; q.fillRect(0, 0, W2, H2); for (let i = 0; i < 14; i++) { const n = i * TAU / 14, r = rim * ss * (i % 2 ? .8 : 1.1); y.drawImage(t, Math.cos(n) * r, Math.sin(n) * r); } }
  y.drawImage(a, 0, 0); grainOver(y, W2, H2);
  const f = canvas(W2, H2), z = f.getContext('2d'); if (sh) { z.shadowColor = 'rgba(25,10,25,.5)'; z.shadowBlur = sh * 1.3 * ss; z.shadowOffsetY = sh * .8 * ss; z.shadowOffsetX = sh * .35 * ss; } z.drawImage(o, 0, 0);
  return { c: freeze(f), w, h };
}

/* ───────── бойцы ───────── */
const flags = {};
for (const cc of new Set(CITIES.map(c => c.cc))) { const im = new Image(); flags[cc] = im; im.onload = () => CITIES.forEach(c => { if (c.cc === cc) c.spr = c.half = null; }); im.src = `../flags/${cc}.png`; }
const R = 18;
function flagDisc(x, c) {
  seed = c.id * 97 + 5; x.save(); poly(x, disc(0, 0, R, R, 17, .035)); x.clip(); x.fillStyle = C.teal; x.fillRect(-R, -R, 2 * R, 2 * R);
  const im = flags[c.cc]; if (im.complete && im.naturalWidth) { const k = Math.max(2.05 * R / im.naturalWidth, 2.05 * R / im.naturalHeight), w = im.naturalWidth * k, h = im.naturalHeight * k; x.drawImage(im, -w / 2, -h / 2, w, h); }
  x.fillStyle = 'rgba(244,215,160,.13)'; x.fillRect(-R, -R, 2 * R, 2 * R); x.restore();
}
const ball = c => c.spr ||= mk(76, 80, x => {
  x.translate(0, 8); flagDisc(x, c);
  for (const ex of [3.5, 12]) { poly(x, disc(ex + .7, -2.6, 4, 5, 10), 'rgba(30,10,20,.35)'); poly(x, disc(ex, -3.6, 4, 5, 10), '#fffaf0'); poly(x, disc(ex + 1.5, -3, 1.9, 2.2, 7), C.ink); }
  poly(x, [[-3, -13], [6, -9.5], [5, -6.8], [-3.5, -10]], C.ink); poly(x, [[18, -12], [9, -9.5], [10, -6.8], [18, -9]], C.ink);
  if (c.hat) { poly(x, [[-15, -13], [-19, -31], [11, -18], [12, -14]], C.red); poly(x, [[-17, -10], [-16, -16], [12, -19], [14, -13]], '#fff8e6'); poly(x, disc(-19, -31, 4.5, 4.5, 8, .1), '#fff8e6'); }
}, c === mine ? { rim: 4.2, rc: C.mustard } : {});
// от павшего остаётся оторванный клочок флага в снегу
const half = c => c.half ||= mk(60, 44, x => {
  x.save(); const p = [[-24, 14], [-24, -2]]; for (let i = 0; i < 9; i++) p.push([-20 + i * 5, (i % 2 ? -5 : 1) + sj(2)]); p.push([24, 14]); poly(x, p); x.clip(); x.translate(0, -2); flagDisc(x, c); x.restore();
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(27,36,71,.5)'; x.fillRect(-30, -22, 60, 44);
}, { rim: 1.6, rc: '#aebccb', sh: 2 });
const tag = c => { if (c.tag) return c.tag; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = '700 13px "Golos Text",sans-serif'; const w = g.measureText(c.name).width + 14; g.restore(); return c.tag = mk(w + 12, 32, x => { seed = c.id * 31 + 1; poly(x, [[-w / 2, -10 + sj(1.5)], [w / 2, -10 + sj(1.5)], [w / 2 + sj(1.5), 10], [-w / 2 + sj(1.5), 10 + sj(1)]], c === mine ? C.mustard : C.cream); x.fillStyle = C.ink; x.font = '700 13px "Golos Text",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(c.name, 0, .5); }, { rim: 0, sh: 2 }); };

const bar = (x, col, a, b, c, d) => poly(x, [[a, b], [a + c, b + .5], [a + c - .4, b + d], [a + .4, b + d - .3]], col);
const gun = draw => mk(72, 48, x => { x.translate(-13, 0); draw(x); for (const p of [[2, 4], [13, 3]]) poly(x, disc(p[0], p[1], 3.6, 3.6, 8, .08), '#f0c9a0'); }, { rim: 1.5, sh: 2 });
const guns = {
  rifle: gun(x => { bar(x, C.wood, -9, -2, 11, 7); bar(x, C.ink, 0, -3, 17, 6); bar(x, C.ink, 16, -1.5, 13, 3); bar(x, C.red, 7, 3, 5, 8); }),
  mg: gun(x => { bar(x, C.blue, -8, -5, 26, 10); bar(x, C.ink, 17, -4, 18, 3); bar(x, C.ink, 17, 1, 18, 3); bar(x, C.mustard, 3, 5, 9, 8); }),
  bow: gun(x => { x.strokeStyle = C.wood; x.lineWidth = 4; x.beginPath(); x.arc(4, 0, 14, -1.3, 1.3); x.stroke(); x.strokeStyle = C.cream; x.lineWidth = 1.4; x.beginPath(); x.moveTo(7, -13); x.lineTo(-3, 0); x.lineTo(7, 13); x.stroke(); bar(x, C.mustard, -3, -1.5, 27, 3); }),
  spear: gun(x => { bar(x, C.wood, -13, -2, 38, 4); poly(x, [[24, -6], [38, 0], [24, 6]], C.ice); }),
  snow: gun(x => { poly(x, disc(16, -4, 7, 7, 10, .07), '#fffaf0'); poly(x, disc(14, -6, 2.4), '#d3dbe0'); }),
  grenade: gun(x => { poly(x, disc(16, -5, 6, 7.5, 9, .05), C.pine); bar(x, C.mustard, 13, -15, 6, 4); }),
  rocket: gun(x => { bar(x, C.pine, -12, -6, 36, 10); bar(x, C.mustard, 2, -6, 5, 10); poly(x, [[24, -8], [36, -1], [24, 6]], C.red); }),
  laser: gun(x => { bar(x, C.cream, -7, -5, 24, 10); bar(x, C.teal, 0, -2.5, 14, 5); bar(x, C.plum, 17, -3, 10, 6); }),
  firework: gun(x => { bar(x, C.plum, -5, -6, 27, 11); bar(x, C.mustard, 2, -6, 5, 11); bar(x, C.mustard, 12, -6, 5, 11); }),
  cannon: gun(x => { bar(x, C.ink, -9, -8, 36, 15); bar(x, C.blue, 22, -9, 7, 17); poly(x, disc(4, 10, 7.5, 7.5, 10), C.wood); poly(x, disc(4, 10, 2.5), C.mustard); }),
};
const shot = (w, h, d, rim = 1.4) => mk(w, h, d, { rim, sh: 1.5 });
const rocketArt = col => x => { poly(x, [[-24, -4], [-14, -3], [-14, 3], [-26, 6], [-19, 0]], C.orange); bar(x, col, -14, -5, 25, 10); poly(x, [[11, -5], [21, 0], [11, 5]], C.red); poly(x, [[-15, -10], [-4, -4], [-4, 4], [-15, 10]], C.red); bar(x, col, -14, -4, 12, 8); };
const missiles = {
  rifle: shot(40, 14, x => bar(x, C.mustard, -13, -1.6, 26, 3.4), 1), mg: shot(40, 14, x => bar(x, C.orange, -12, -1.6, 24, 3.4), 1),
  bow: shot(54, 22, x => { bar(x, C.wood, -20, -1.4, 34, 3); poly(x, [[12, -5], [22, 0], [12, 5]], C.ice); poly(x, [[-23, -6], [-13, 0], [-23, 6]], C.red); }),
  spear: shot(72, 24, x => { bar(x, C.wood, -30, -2, 46, 4); poly(x, [[14, -6], [31, 0], [14, 6]], C.ice); }),
  snow: shot(26, 26, x => poly(x, disc(0, 0, 7.5, 7.5, 9, .08), '#fffaf0')), grenade: shot(30, 30, x => { poly(x, disc(0, 0, 7, 8, 9, .06), C.pine); bar(x, C.mustard, -3, -11, 6, 5); }),
  cannon: shot(32, 32, x => { poly(x, disc(0, 0, 9.5, 9.5, 11, .05), C.ink); poly(x, disc(-3, -3, 2.6), C.blue); }),
  firework: shot(56, 28, x => { poly(x, [[-24, -5], [-12, 0], [-24, 5]], C.mustard); bar(x, C.plum, -13, -5, 24, 10); bar(x, C.mustard, -4, -5, 6, 10); poly(x, [[11, -7], [22, 0], [11, 7]], C.orange); }),
  rocket: shot(62, 30, rocketArt('#fffaf0')), nuke: shot(62, 30, x => { rocketArt(C.pine)(x); poly(x, disc(0, 0, 4), C.mustard); }),
};

/* ───────── бумажные взрывы ───────── */
seed = 404;
const burst = cols => [0, 1, 2].map(() => mk(150, 150, x => cols.forEach((c, i) => { x.save(); x.rotate(srnd() * 3); if (i) { x.shadowColor = 'rgba(40,10,20,.35)'; x.shadowBlur = 5; x.shadowOffsetY = 3; } const r = 62 * (1 - i * .235); poly(x, star(9 + Math.floor(srnd() * 3), r, r * .62), c); x.restore(); }), { rim: 2.4, ss: 1.5 }));
const BURST = { fire: burst([C.red, C.orange, C.mustard, '#fff5d6']), ice: burst([C.blue, C.ice, '#dce8e6']), party: burst([C.plum, C.orange, C.mustard, C.cream]), green: burst([C.pine, C.green, C.cream]), snow: burst(['#dfe4df', '#fffaf0']) };
const cloud = col => [0, 1].map(() => mk(110, 90, x => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; poly(x, disc(Math.cos(a) * 20 + sj(4), Math.sin(a) * 12 + sj(4), 15 + srnd() * 7, 14 + srnd() * 5, 13, .04), col); } poly(x, disc(0, 0, 22, 14), col); }, { rim: 2, ss: 1.5 }));
const PUFF = { smoke: cloud('#b9a99a'), dust: cloud('#f7efdc'), dark: cloud('#7a6472') };
const bits = {}; for (const [k, cols] of Object.entries({ fire: [C.red, C.orange, C.mustard, C.cream], ice: [C.ice, C.blue, C.cream], party: [C.plum, C.mustard, C.orange, C.teal, C.cream], green: [C.green, C.cream], snow: ['#fffaf0', '#dfe4df'] })) bits[k] = cols.flatMap(c => [mk(22, 22, x => poly(x, [[-6, -4 + sj(2)], [6, -5], [6 + sj(2), 5], [-5, 4]], c), { rim: 0, sh: 1.2 }), mk(22, 22, x => poly(x, [[-6, 5], [1 + sj(3), -7], [7, 4 + sj(2)]], c), { rim: 0, sh: 1.2 })]);
const flake = [C.ice, '#fffaf0', '#c4d6dc'].map(col => mk(52, 52, x => { for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * TAU / 6); bar(x, col, -2.2, 0, 4.4, 21); poly(x, [[0, 9], [-8, 16], [-6, 19], [0, 14], [6, 19], [8, 16]], col); x.restore(); } poly(x, disc(0, 0, 6, 6, 6, .02), col); }, { rim: 0, sh: 2, ss: 1.5 }));
const mush = mk(420, 440, x => { // ядерный гриб, раскрывается как книжка-раскладушка
  const lay = (col, k) => { x.save(); x.shadowColor = 'rgba(40,10,20,.4)'; x.shadowBlur = 12; x.shadowOffsetY = 6; x.beginPath(); const add = p => { p.forEach((e, i) => i ? x.lineTo(...e) : x.moveTo(...e)); x.closePath(); }; add([[-62 * k, 205], [-34 * k, 60], [-26 * k, -60], [26 * k, -60], [36 * k, 60], [66 * k, 205]]); for (const [a, b, r] of [[-105, -70, 58], [-50, -115, 72], [35, -122, 76], [105, -72, 60], [0, -70, 72], [-75, 192, 34], [75, 194, 36]]) add(disc(a * (k * .9 + .1), b + (1 - k) * 12, r * k, r * k * .92, 15, .035)); x.fillStyle = col; x.fill(); x.restore(); };
  lay(C.red, 1.12); lay(C.orange, .9); lay(C.mustard, .64); lay('#fff5d6', .36);
}, { rim: 5, ss: 1.4, sh: 7 });

/* ───────── босс из картона ───────── */
const BW = 560, BH = 700, BSS = 1.6;
const bossSpr = (() => {
  seed = 99; const pts = [[70, 560], [28, 480], [44, 390], [12, 330], [40, 250], [24, 170], [84, 140], [90, 84], [40, 22], [138, 58], [190, 34], [232, 26], [282, 36], [330, 60], [436, 16], [386, 92], [400, 140], [464, 156], [440, 210], [518, 254], [470, 300], [536, 370], [482, 420], [522, 510], [450, 560], [380, 596], [150, 598]];
  const p = []; pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; p.push(a, [(a[0] + b[0]) / 2 + sj(9), (a[1] + b[1]) / 2 + sj(9)]); });
  const soft = (x, b = 9) => { x.shadowColor = 'rgba(20,5,15,.55)'; x.shadowBlur = b; x.shadowOffsetY = b * .6; };
  return mk(BW, BH, x => {
    x.translate(-BW / 2, -BH / 2); poly(x, p, C.maroon); x.save(); poly(x, p); x.clip();
    // бахрома из полосок бумаги
    for (let r = 0; r < 9; r++) { const y = 610 - r * 66, col = [C.wine, '#812c40', C.maroon][r % 3]; soft(x, 7); const e = [[-20, y - 80], [600, y - 80]]; for (let a = 600; a > -30; a -= 34) e.push([a + sj(3), y - 24 + sj(4)], [a - 17 + sj(3), y + 8 + sj(7)]); poly(x, e, col); }
    x.restore();
    // цифры: оранжевая подложка и кремовый картон
    const digit = (d, dx, dy) => { x.save(); x.translate(dx, dy); x.lineJoin = 'miter'; x.miterLimit = 3; const q = new Path2D(); if (d === 2) { q.moveTo(18, 58); q.bezierCurveTo(16, -8, 130, -8, 126, 58); q.bezierCurveTo(124, 100, 46, 118, 26, 172); q.lineTo(138, 172); } if (d === 7) { q.moveTo(8, 14); q.lineTo(130, 14); q.lineTo(62, 186); } if (d === 0) q.ellipse(75, 90, 62, 86, 0, 0, TAU);
      if (d === 0) { x.fillStyle = C.ink; x.fill(q); x.save(); x.clip(q); soft(x); poly(x, disc(75, 104, 40, 56, 14), C.wine); poly(x, disc(75, 128, 26, 34, 12), C.red); x.restore(); }
      soft(x, 12); x.lineWidth = 52; x.strokeStyle = C.orange; x.stroke(q); soft(x, 6); x.lineWidth = 38; x.strokeStyle = C.cream; x.stroke(q); x.restore(); };
    digit(2, 88, 158); digit(0, 278, 147); digit(2, 88, 378); digit(7, 286, 378);
    // глаз-циферблат
    soft(x, 10); poly(x, disc(235, 92, 60, 60, 22, .02), C.mustard); poly(x, disc(235, 92, 50, 50, 22, .02), '#fff6df'); x.shadowColor = 'transparent';
    for (let i = 0; i < 12; i++) { x.save(); x.translate(235, 92); x.rotate(i * TAU / 12); bar(x, C.maroon, -2, -46, 4, i % 3 ? 7 : 12); x.restore(); }
    soft(x, 5); poly(x, disc(227, 92, 21, 21, 14, .03), C.red); poly(x, disc(225, 92, 8, 16, 9, .03), C.ink);
  }, { rim: 5, ss: BSS, sh: 9 });
})();
const brow = mk(190, 90, x => poly(x, [[-82, 8], [-52, -28], [44, -32], [82, -10], [4, 26]], C.wine), { rim: 3 });
const partyHat = mk(130, 150, x => { x.rotate(.24); x.save(); poly(x, [[-44, 56], [2, -56], [46, 54]]); x.clip(); x.fillStyle = C.teal; x.fillRect(-60, -60, 130, 130); for (let i = 0; i < 4; i++) poly(x, [[-60, 46 - i * 36], [60, 22 - i * 36], [60, 38 - i * 36], [-60, 62 - i * 36]], C.mustard); x.restore(); poly(x, star(9, 17, 8), C.red.replace('c8', 'd8')); x.translate(2, -56); poly(x, star(9, 16, 8), C.cream); }, { rim: 3 });
const claw = mk(130, 130, x => { poly(x, disc(-10, 0, 31, 31, 12, .06), C.maroon); for (const k of [-.75, -.05, .65]) { x.save(); x.rotate(k); poly(x, [[8, -11], [34, -12], [57, 6], [32, 9], [8, 11]], C.cream); x.restore(); } poly(x, disc(-10, 0, 7), C.mustard); }, { rim: 2.6, rc: '#fff6df' });
const footSpr = mk(170, 90, x => { poly(x, [[-62, 26], [-52, -14], [-8, -34], [46, -26], [62, 26]], C.maroon); for (let i = 0; i < 3; i++) poly(x, [[-66 + i * 32, 30], [-52 + i * 32, -2], [-32 + i * 32, 30]], C.cream); }, { rim: 3 });

/* ───────── размеры, мир ───────── */
let W = 1920, VW = 1920, scale = 1, dpr = 1, K = 1, OX = 0, OY = 0, camX = 0, camUser = null, oldW = null, newW = null, quality = 1, viewH = 900, order = CITIES;
const G = 555, FIELD = 284, FOOT = 828, LIFT = 170, tear = [];
function resize() {
  const cw = innerWidth; viewH = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, quality < .7 ? 1 : 2);
  cv.width = Math.round(cw * dpr); cv.height = Math.round(viewH * dpr); cv.style.height = viewH + 'px';
  scale = viewH / (H + LIFT); VW = cw / scale; W = Math.max(VW, 1500); K = scale * dpr;
  layout();
  oldW = world({ sky: ['#3b3270', C.plum, '#b9503f', C.orange, C.mustard], moon: '#f6d27a', hill: ['#5d4a80', '#46648a', C.teal], fir: [C.pine, '#2a4f4b'], snow: ['#fbf1da', '#efe0c2', '#e4d2b4'], wall: C.maroon, win: C.mustard, star: C.cream, lit: true });
  newW = world({ sky: ['#10152c', '#161d3a', '#1b2447', '#222e57', '#2a3866'], moon: '#5d6c96', hill: ['#26325c', '#1f2a4f', '#192244'], fir: ['#131a35', '#182142'], snow: ['#5d7096', '#506389', '#44567b'], wall: '#131a35', win: '#1d274b', star: '#7f8db3', lit: false });
  camUser = null;
}
function layout() {
  const ROWS = 8, w = zones.map(z => Math.max(.62, z.list.length / ROWS)), sum = w.reduce((a, b) => a + b, 0);
  let x = W - 190; const unit = (W - 225) / sum; seed = 31;
  zones.forEach((z, i) => {
    z.x1 = x; z.x0 = x -= w[i] * unit; z.w = w[i] * unit;
    const n = z.list.length, cols = Math.ceil(n / ROWS), shift = Math.floor(srnd() * ROWS);
    z.list.forEach((c, j) => {
      const col = Math.floor(j / ROWS), row = n < ROWS ? (shift + j * Math.max(1, Math.floor(ROWS / n)) + (i % 2)) % ROWS : j % ROWS, cw = z.w / cols;
      c.x = clamp(z.x1 - (col + .5 + (row % 2 ? .22 : -.22)) * cw, 26, W - 20); c.y = G + 26 + row * (FIELD - 34) / (ROWS - 1) + sj(4); c.s = .86 + .28 * (c.y - G) / FIELD;
    });
  });
  order = [...CITIES].sort((a, b) => a.y - b.y);
  seed = 12; tear.length = 0; let o = 0; for (let y = -LIFT - 10; y <= H + 10; y += 11) { o = clamp(o + sj(15), -44, 44); tear.push([o, y, 6 + srnd() * 9]); }
}
function world(p) {
  const k = Math.min(K, 2), b = canvas(W * k, (H + LIFT) * k), x = b.getContext('2d'); x.scale(k, k); seed = 2027;
  const soft = (r = 12) => { x.shadowColor = 'rgba(25,8,25,.42)'; x.shadowBlur = r * k; x.shadowOffsetY = -r * .3 * k; }, flat = () => x.shadowColor = 'transparent';
  const layer = (y, amp, col, step, ph, rim) => { const e = [[-30, H + 40]]; for (let a = -30; a <= W + 40; a += step) e.push([a, y + Math.sin(a / 260 + ph) * amp + Math.sin(a / 97 + ph * 2) * amp * .35 + sj(2.5)]); e.push([W + 40, H + 40]); soft(); if (rim) { poly(x, e.map(q => [q[0], q[1] - 3 - srnd() * 2]), rim); flat(); } poly(x, e, col); flat(); };
  x.fillStyle = p.sky[0]; x.fillRect(0, 0, W, H + LIFT); x.translate(0, LIFT);
  for (let i = 0; i < 70; i++) { x.save(); x.translate(srnd() * W, srnd() * (290 + LIFT) - LIFT); x.rotate(srnd() * 3); const r = 1.6 + srnd() * srnd() * 6; poly(x, r > 4 ? star(5, r, r * .45, .05) : disc(0, 0, r, r, 6), p.star); x.restore(); }
  soft(16); poly(x, disc(W * .3, 190, 47, 47, 26, .015), p.moon); flat(); x.globalAlpha = .13; for (const [a, c, r] of [[-15, -10, 10], [14, 9, 13], [10, -20, 6]]) poly(x, disc(W * .3 + a, 190 + c, r), C.maroon); x.globalAlpha = 1;
  layer(265, 24, p.sky[1], 26, 1); layer(345, 20, p.sky[2], 26, 3); layer(408, 17, p.sky[3], 26, 5); layer(458, 13, p.sky[4], 26, 2);
  // горы с бумажными шапками
  const mount = (base, amp, col, step) => { for (let a = -step / 2; a < W + step; a += step * (.7 + srnd() * .5)) { const h = amp * (.55 + srnd() * .5), w = h * (.75 + srnd() * .25), l = [a - w, base + 60], t = [a, base - h], r = [a + w * 1.1, base + 60]; soft(9); poly(x, [l, [a - w * .5 + sj(6), base + 60 - (h + 60) * .52], t, [a + w * .52 + sj(6), base + 60 - (h + 60) * .5], r], col); flat(); const s = .3; poly(x, [t, [a + w * 1.1 * s, t[1] + (h + 60) * s], [a + w * .12, t[1] + (h + 60) * s * .72], [a - 2, t[1] + (h + 60) * s * 1.12], [a - w * .13, t[1] + (h + 60) * s * .75], [a - w * s, t[1] + (h + 60) * s]], p.snow[0]); } };
  mount(495, 150, p.hill[0], 200); mount(525, 95, p.hill[1], 150); layer(520, 12, p.hill[2], 24, 4);
  const fir = (a, y, s, deco) => { soft(5); poly(x, [[a - 4 * s, y + 3], [a - 3 * s, y - 14 * s], [a + 3 * s, y - 14 * s], [a + 4 * s, y + 3]], p.lit ? C.wood : p.wall); for (let i = 0; i < 3; i++) { const w = (30 - i * 7) * s, b0 = y - (9 + i * 21) * s; poly(x, [[a - w, b0 + sj(2)], [a + sj(1.5), b0 - 34 * s], [a + w, b0 + sj(2)], [a + w * .4, b0 + 4 * s], [a - w * .3, b0 + 3 * s]], p.fir[i % 2]); } flat(); if (deco) { for (let i = 0; i < 9; i++) { const h = srnd(), w = (1 - h) * 21 * s; poly(x, disc(a + sj(w), y - (13 + h * 58) * s, 3 * s, 3 * s, 7), [C.red, C.mustard, C.cream, C.orange][i % 4]); } x.save(); x.translate(a, y - 87 * s); x.rotate(-.3); poly(x, star(5, 11 * s, 5 * s, .04), C.mustard); x.restore(); } };
  for (let a = 0; a < W; a += 30 + srnd() * 34) fir(a, G - 2 + srnd() * 8, .5 + srnd() * .42);
  layer(G + 4, 4, p.snow[0], 22, 1, p.lit ? '#fffaf0' : '#7487ab');
  for (let a = 80; a < W; a += 235 + srnd() * 120) {
    const y = G + 13, w = 60 + srnd() * 20; soft(8); poly(x, [[a, y], [a + 1, y - 40], [a + w, y - 39], [a + w + 1, y]], p.wall); poly(x, [[a + w - 20, y - 48], [a + w - 20, y - 76], [a + w - 7, y - 76], [a + w - 7, y - 40]], p.wall); poly(x, [[a - 12, y - 36], [a + w / 2, y - 75], [a + w + 12, y - 37], [a + w / 2, y - 60 + 12]], p.snow[0]); flat();
    for (const q of [9, w - 24]) { poly(x, [[a + q, y - 12], [a + q, y - 28], [a + q + 15, y - 28], [a + q + 15, y - 12]], p.win); bar(x, p.wall, a + q + 6.5, y - 28, 2, 16); }
    fir(a + w + 42, y + 5, 1, p.lit);
  }
  layer(G + 96, 7, p.snow[1], 24, 3); layer(G + 205, 7, p.snow[2], 24, 5);
  if (p.lit) { // бумажные флажки
    const sag = a => 30 + 46 * Math.sin((a % 460) / 460 * Math.PI); x.strokeStyle = C.cream; x.lineWidth = 2; x.beginPath(); for (let a = 0; a <= W; a += 10) x.lineTo(a, sag(a)); x.stroke(); soft(5);
    let i = 0; for (let a = 16; a < W; a += 38) { const y = sag(a); poly(x, [[a - 11, y], [a + 11, sag(a + 11)], [a + sj(2), y + 25]], [C.red, C.mustard, C.teal, C.cream, C.orange][i++ % 5]); } flat();
  }
  grainOver(x, W * k, (H + LIFT) * k, k); return freeze(b);
}

/* ───────── частицы и снаряды ───────── */
const parts = [], shots = [], texts = [], pops = [];
let tG = 0, P = 0; // P: время поз, 12 кадров в секунду
const MAXP = 420;
const part = (s, x, y, vx, vy, life, sz, o) => { if (parts.length < MAXP * quality) parts.push({ s, x, y, vx, vy, life, max: life, sz, r: rnd(TAU), vr: 0, gr: 0, mode: 0, ...o }); };
const confetti = (k, x, y, n, v) => { for (let i = 0; i < n * quality; i++) { const a = rnd(TAU); part(pick(bits[k]), x, y, Math.cos(a) * rnd(v, v * .3), Math.sin(a) * rnd(v, v * .3) - v * .4, rnd(1.1, .5), rnd(1.15, .6), { vr: rnd(9, -9), gr: 520, mode: 1 }); } };
function boom(x, y, p, k = 'fire') {
  part(pick(BURST[k]), x, y, 0, 0, .24 + .14 * Math.min(p, 2), .25 + .46 * p, { mode: 2 });
  if (p > .4) confetti(k, x, y, 4 * p, 210 + 70 * p); if (p > 1) part(pick(PUFF[k === 'ice' || k === 'snow' ? 'dust' : 'smoke']), x + rnd(14, -14), y - 12, rnd(20, -20), -46, .8, .5 + p * .2, { mode: 3, r: 0 });
}
const text = (s, x, y, size) => { if (texts.length < 9) texts.push({ s, x, y, size, life: 1, r: rnd(.16, -.16) }); };
let heroes = null, shake = 0, hurt = 0, push = 0, power = 1, wonG = 0;
const quake = v => { if (!calm) shake = Math.min(17, Math.max(shake, v)); };
const S = { // скорость, гравитация, мощь
  rifle: [1100, 0, .25], mg: [1150, 0, .22], bow: [600, 420, .3], spear: [540, 420, .4], snow: [500, 460, .4], grenade: [420, 520, 1.1], rocket: [450, 60, 1.35], laser: [0, 0, .6], firework: [460, 160, 1.2], cannon: [560, 380, 1.25], nuke: [320, 330, 6],
};
function fire(c, type = c.gun) {
  const [v, gr, pow] = S[type], x = c.x + c.ox + 24 * c.s, y = c.y, tx = front + rnd(330, 45), ty = FOOT - rnd(525, 95); if (tx < x + 10) return; c.rec = 1;
  if (type === 'laser') { shots.push({ type, x, y, tx, ty, t: 0, T: .26, pow, x0: x, y0: y }); boom(tx, ty, .6, 'green'); hit(tx, ty, pow); snd('laser', { x }); return; }
  const T = Math.hypot(tx - x, ty - y) / v; shots.push({ type, x, y, x0: x, y0: y, tx, ty, t: 0, T, pow, vx: (tx - x) / T, vy: (ty - y - .5 * gr * T * T) / T, gr, sm: 0 });
  if (v > 1000) part(pick(BURST.fire), x + 9, y - 2, 0, 0, .09, .16, { mode: 2 }); else if (pow > 1) part(pick(PUFF.dust), x - 30, y, -50, -10, .45, .28, { mode: 3, r: 0 });
  if (type === 'nuke') { snd('falling', { x: tx, delay: Math.max(0, T - 1.9), rate: Math.max(1, 1.9 / T) }); snd('rocket', { x, v: .4, rate: .6 }); }
  else if (v > 1000) { if (c.burst === 1) snd(type, { x, v: rnd(1.1, .45), rate: rnd(1.12, .86) }); } // звук на целую очередь, не на каждую пулю
  else snd(type === 'cannon' ? 'cannon' : pow > 1 && type !== 'grenade' ? 'rocket' : 'bow', { x, v: rnd(1.1, .6), rate: rnd(1.15, .85) });
}
// HP у всех игроков должно совпадать, поэтому урон городов зависит только от времени, а урон героев берётся из общего топа
const NOPE = ['ИММУНИТЕТ', 'БЛОК', 'МИМО КАССЫ', 'ЩЕКОТНО'], TOTAL = 2.027e12;
const MAXHP = qs.get('room') && +qs.get('hp') || 1e13, cityDmg = t => TOTAL * clamp((t - T0) / (LAST - T0), 0, 1), hpAt = t => clamp(MAXHP - cityDmg(t) - (heroes ? heroes.total(t) : 0), 0, MAXHP);
// чем меньше выживших, тем больнее бьют: половина ×2, треть ×3, десятая часть и меньше ×10
const powerAt = t => { let a = 0; for (const c of CITIES) if (c.dead > t) a++; return Math.min(10, CITIES.length / Math.max(1, a)); }, mul = p => '×' + p.toFixed(1).replace('.0', '').replace('.', ',');
const num = n => Math.floor(n).toLocaleString('ru');
function hit(x, y, pow) { hurt = Math.min(1, hurt + pow * .12); if (pow > 1) push = Math.min(20, push + pow * 1.1); const d = pow > 1 ? rnd(9e5, 1e5) : pow * rnd(4e4, 4e3); if (Math.random() < (pow > 1 ? .2 : .02)) text(Math.random() < .2 ? pick(NOPE) : '-' + num(d * power), x, y - 10, 17 + pow * 3); }
function nukeHit(x) { quake(17); push = 34; snd('nuke', { x }); snd('roar', { x: front + 280, delay: 2.1, v: 1.15, rate: .82 }); if (cities() && Math.random() < .5) snd('groan', { delay: 3.4 }); const y = FOOT + 10; pops.push({ x, y, t: 0 }); confetti('fire', x, y - 260, 34, 520); for (let i = 0; i < 7; i++) part(pick(PUFF.smoke), x + (i - 3) * 46, y - 10, (i - 3) * 70, -20, 1.5, .9, { mode: 3, r: 0 }); shove(x - 300, 420, 160); const d = rnd(9e8, 3e8) * power; text('-' + num(d), x, y - 440, 40); say('Ядерка не помогла'); }

/* ───────── логика босса ───────── */
let front = 0, attack = null, nextAtk = 2, stepPh = 0, chomp = 0, over = false, nukeCd = 6, bobY = 0, lastSay = -9;
function bossX(t) {
  if (t <= T0) return W + 90 - 280 * clamp(1 - (T0 - t) / 36e5, 0, 1);
  for (let i = 1; i < zones.length; i++) if (t < zones[i].t) { const a = zones[i - 1], b = zones[i]; return a.x1 + (b.x1 - a.x1) * (t - a.t) / (b.t - a.t); }
  const l = zones[zones.length - 1]; return l.x1 + (60 - l.x1) * clamp((t - TL) / 15000, 0, 1);
}
const mouth = () => [front + 283, FOOT - 423 + bobY];
function startAttack() {
  const live = CITIES.filter(c => !c.state && c.x < front && c.x > front - 520), r = Math.random(); if (!live.length) return; const c = pick(live);
  attack = r < .4 ? { k: 'slam', t: 0, T: 1.3 } : r < .72 ? { k: 'breath', t: 0, T: 2 } : { k: 'beam', t: 0, T: 1.5, a: front - 60, b: Math.max(30, c.x - 150), y: c.y }; const bx = { x: front + 200 };
  if (attack.k === 'breath') snd('breath', bx); else if (attack.k === 'beam') snd('beam', bx); else snd('swing', { ...bx, delay: .1 });
  if ((roars = !roars)) snd('roar', { ...bx, rate: rnd(1.08, .85) });
}
function shove(x, rad, f) { for (const c of CITIES) if (!c.state) { const d = Math.abs(c.x - x); if (d < rad) { c.vx -= f * (1 - d / rad); c.k = 1; } } }
function updAttack(dt) {
  if (!attack) { if ((nextAtk -= dt) < 0) { startAttack(); nextAtk = rnd(4, 1.8); } return; }
  const a = attack, p0 = a.t / a.T, p = (a.t += dt) / a.T;
  if (a.k === 'slam' && p0 < .6 && p >= .6) { const x = front - 95; quake(13); snd('step', { x, v: 1.35, rate: .8 }); snd('boom', { x, v: 4.2, rate: .55, force: true }); boom(x, FOOT - 40, 2.4, 'snow'); for (let i = -4; i <= 4; i++) part(pick(PUFF.dust), x + i * 30, FOOT - 20, i * 95, -30, .75, .6, { mode: 3, r: 0 }); shove(x, 330, 260); }
  if (a.k === 'breath' && p > .12) { const [mx, my] = mouth(); for (let i = 0; i < 2; i++) part(pick(flake), mx - 60, my + rnd(24, -24), -rnd(640, 380), rnd(330, 110), rnd(1, .6), rnd(1.05, .4), { vr: rnd(7, -7), mode: 1 }); if (Math.random() < dt * 7) shove(front - rnd(420, 40), 130, 70); }
  if (a.k === 'beam' && p > .2) { a.x = a.a + (a.b - a.a) * (p - .2) / .8; if ((a.n = (a.n || 0) - dt) < 0) { a.n = .1; boom(a.x, a.y + 8, 1.05); shove(a.x, 80, 120); quake(4); snd('boom', { x: a.x, v: 1.5, rate: rnd(1.3, 1) }); } }
  if (p >= 1) attack = null;
}
function kill(c, silent) { c.state = silent ? 2 : 1; c.dt = 0; if (silent) return; if (tG - lastKill > 12) snd('roar', { x: front + 200, v: 1.1, rate: .9 }); lastKill = tG; panic = 1; snd('scream', { x: c.x, rate: rnd(1.2, .82) }); if (tG - lastSay > .7 || c === mine) say(c === mine ? `Твой город пал: ${c.name}` : `${c.name}: город пал`); }

/* ───────── обновление ───────── */
function win(t) { // босс добит. Кто зашёл позже, восстанавливает момент победы по последним ударам
  const at = simulated ? t : Math.min(t, Math.max(T0 + (MAXHP - heroes.total(t)) / TOTAL * (LAST - T0), heroes.last())); if (at >= LAST) return;
  wonT = at; wonG = tG; attack = null; for (const c of CITIES) if (c.dead > at) c.state = 0; heroes.won(); $('act').hidden = true;
  say('2027 повержен!'); quake(17); snd('roar', { v: 1.2, rate: .6, force: true }); snd('nuke', { delay: 1, v: .8, force: true });
}
function party(dt) { // города празднуют
  for (const c of CITIES) if (!c.state && Math.random() < dt * .7) c.k = 1;
  if (Math.random() < dt * 5) { const x = camX + rnd(VW), y = rnd(330, 20); boom(x, y, rnd(1.5, .8), 'party'); confetti('party', x, y, 12, 330); snd('crackle', { x, v: .8 }); }
}
function update(dt, t) {
  tG += dt; P = Math.floor(tG * 12) / 12;
  push *= Math.exp(-dt * 2.2); hurt *= Math.exp(-dt * 5); shake *= Math.exp(-dt * 6); chomp = Math.max(0, chomp - dt * 3);
  const won = wonT !== null, p0 = stepPh; if (!won) stepPh = P * 1.9; if (Math.floor(p0 / Math.PI) !== Math.floor(stepPh / Math.PI)) { quake(3); snd('step', { x: front + 200, rate: rnd(1.05, .93) }); for (let i = 0; i < 3; i++) part(pick(PUFF.dust), front + rnd(330, 40), FOOT, rnd(60, -60), -20, .6, .4, { mode: 3, r: 0 }); }
  bobY = -Math.abs(Math.sin(stepPh)) * 10; front = bossX(t) + push + Math.sin(stepPh) * 6;
  let alive = 0;
  for (const c of CITIES) {
    if (c.state === 0) {
      if (t >= c.dead) { kill(c, t - c.dead > 30000 * speed); continue; }
      alive++; const d = Math.max(0, front - c.x) / W;
      c.vx += (-c.ox * 26 - c.vx * 6) * dt; c.ox += c.vx * dt; c.rec = Math.max(0, c.rec - dt * 7); c.k = Math.max(0, c.k - dt * 1.6);
      if (!won && (c.cool -= dt) < 0) {
        const heavy = S[c.gun][2] > 1, auto = c.gun === 'mg' || c.gun === 'rifle'; c.burst = (c.burst || 0) + 1; c.cool = (c.gun === 'mg' ? .13 : auto ? .2 : heavy ? 2.8 : 1.6) * rnd(1.4, .7) * (heavy ? 1 + d * 2 : 1);
        if (auto && c.burst > 5) { c.burst = 0; c.cool = rnd(1.8, .6) + d * 7; }
        if (shots.length < 170 * quality && c.x < front - 10) fire(c);
      }
    } else if (c.state === 1 && (c.dt += dt / 1.15) >= 1) { c.state = 2; chomp = 1; const [mx, my] = mouth(); boom(mx, my, 1.1, 'party'); confetti('party', mx, my, 12, 330); boom(c.x, c.y, .9, 'snow'); quake(5); snd('chomp', { x: mx, rate: rnd(1.1, .9) }); }
  }
  const pw = powerAt(t); if (Math.floor(pw) > Math.floor(power) && tG > 3 && !won) say(`Урон теперь ${mul(Math.floor(pw))}`); power = pw;
  if (won) party(dt); else updAttack(dt); heroes.update(dt); if (!won && alive && hpAt(t) <= 0) win(t);
  if (!won && (nukeCd -= dt) < 0) { nukeCd = rnd(20, 12); const n = CITIES.filter(c => c.nuke && !c.state && c.x < front - 200); if (n.length) fire(pick(n), 'nuke'); }
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.t += dt; if (s.type !== 'laser') { s.x = s.x0 + s.vx * s.t; s.y = s.y0 + s.vy * s.t + .5 * s.gr * s.t * s.t; if (s.pow > 1.15 && s.type !== 'cannon' && (s.sm -= dt) < 0) { s.sm = .12 / quality; part(s.type === 'firework' ? pick(bits.party) : pick(PUFF.dust), s.x - 16, s.y, 0, 0, .5, s.type === 'firework' ? .8 : .2, { mode: 3 }); } }
    if (s.t >= s.T) { shots[i] = shots[shots.length - 1]; shots.pop(); if (s.type === 'nuke') nukeHit(s.tx); else if (s.type !== 'laser') { boom(s.tx, s.ty, s.pow, s.type === 'firework' ? 'party' : s.type === 'snow' ? 'snow' : 'fire'); hit(s.tx, s.ty, s.pow); if (s.pow > 1) snd(s.type === 'firework' ? 'crackle' : 'boom', Math.random() < .12 ? { x: s.tx, v: 2.6, rate: rnd(.7, .5) } : { x: s.tx, v: rnd(1.1, .4), rate: rnd(1.2, .72) }); } }
  }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; if ((p.life -= dt) <= 0) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } p.vy += p.gr * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; }
  for (let i = texts.length - 1; i >= 0; i--) { texts[i].y -= 34 * dt; if ((texts[i].life -= dt * .75) <= 0) texts.splice(i, 1); }
  for (let i = pops.length - 1; i >= 0; i--) if ((pops[i].t += dt) > 2.1) pops.splice(i, 1);
  if (won && tG - wonG > 6 && !over) { over = true; $('dtitle').textContent = 'Мы победили'; $('dtext').textContent = `2027 повержен. Уцелело городов: ${alive} из ${CITIES.length}. ` + heroes.best() + (simulated ? 'Но это только повтор.' : 'Новый год теперь безопасен.'); $('death').classList.add('on'); }
  if (!alive && t > LAST + 3500 * Math.min(speed, 30) && !over) { over = true; $('dtext').textContent = `2027 поглотил все города планеты: ${CITIES.length} из ${CITIES.length}. У босса осталось ${num(hpAt(t))} HP. ` + heroes.best() + (Date.now() > LAST ? 'С Новым годом. Дальше придётся жить внутри него.' : 'Но это только повтор: в реальности кто-то ещё держится.'); $('death').classList.add('on'); snd('roar', { v: 1.2, rate: .7 }); snd('step', { delay: 1.9, v: 1.3, rate: .7 }); }
  return alive;
}

/* ───────── рисование ───────── */
const base = () => g.setTransform(K, 0, 0, K, OX, OY);
function put(s, x, y, r = 0, sx = 1, sy = sx) { const c = Math.cos(r) * K, d = Math.sin(r) * K; g.setTransform(c * sx, d * sx, -d * sy, c * sy, x * K + OX, y * K + OY); g.drawImage(s.c, -s.w / 2, -s.h / 2, s.w, s.h); }
const boil = (i, a) => Math.sin(i * 12.9898 + Math.floor(P * 5) * 78.233) * a; // дрожание поз между кадрами
function strip(x1, y1, x2, y2, w, col, rim) { // бумажная полоска
  const a = Math.atan2(y2 - y1, x2 - x1), c = Math.cos(a), s = Math.sin(a), L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(2, Math.round(L / 60)), q = Math.floor(P * 12);
  for (const [ww, cc, oy] of [[w + 6, 'rgba(30,8,20,.25)', 5], [w + 5, rim, 0], [w, col, 0]]) { const e = []; for (let i = 0; i <= n; i++) { const l = L * i / n, j = ww / 2 + Math.sin(i * 7 + q * 3) * w * .13; e.push([x1 + c * l + s * j, y1 + s * l - c * j + oy]); } for (let i = n; i >= 0; i--) { const l = L * i / n, j = ww / 2 + Math.sin(i * 5 + q * 2) * w * .13; e.push([x1 + c * l - s * j, y1 + s * l + c * j + oy]); } poly(g, e, cc); }
}
function limb(x1, y1, x2, y2, x3, y3, w) { base(); strip2(x1, y1, x2, y2, w); strip2(x2, y2, x3, y3, w * .86); for (const [a, b] of [[x2, y2]]) { g.fillStyle = C.wine; g.beginPath(); g.arc(a, b, 10, 0, TAU); g.fill(); g.fillStyle = C.mustard; g.beginPath(); g.arc(a, b - 1, 8, 0, TAU); g.fill(); } }
function strip2(x1, y1, x2, y2, w) { g.lineCap = 'round'; for (const [k, c, o] of [[w + 7, 'rgba(25,6,18,.28)', 7], [w + 8, C.cream, 0], [w, '#7c2a3f', 0]]) { g.lineWidth = k; g.strokeStyle = c; g.beginPath(); g.moveTo(x1, y1 + o); g.lineTo(x2, y2 + o); g.stroke(); } }
function drawFallen() { // босс падает на спину
  const p = clamp((Math.floor((tG - wonG) * 12) / 12 - .5) / 1.1, 0, 1), a = p * p * 1.32, h = 660 - BH / 2, px = front - 70 + BW / 2, cx = px + Math.sin(a) * h, cy = FOOT - Math.max(Math.cos(a) * h, BW * .3 * p), at = (x, y) => [cx + x * Math.cos(a) - y * Math.sin(a), cy + x * Math.sin(a) + y * Math.cos(a)];
  if (p === 1 && !drawFallen.hit) { drawFallen.hit = true; quake(17); snd('boom', { x: cx, v: 5, rate: .5, force: true }); for (let i = -5; i <= 5; i++) part(pick(PUFF.dust), cx + i * 45, FOOT, i * 80, -40, .9, .8, { mode: 3, r: 0 }); } if (p < 1) drawFallen.hit = false;
  put(bossSpr, cx, cy, a); put(partyHat, ...at(338 - BW / 2, 2 - BH / 2), a + .1); const [ex, ey] = at(235 - BW / 2, 92 - BH / 2); base(); g.lineCap = 'butt'; g.lineWidth = 13; g.strokeStyle = C.ink; g.beginPath(); for (const k of [-1, 1]) { g.moveTo(ex - 26, ey - 26 * k); g.lineTo(ex + 26, ey + 26 * k); } g.stroke();
}
function drawBoss() {
  const jx = hurt > .3 ? boil(3, 5 * hurt) : 0, x = front - 70 + jx, y = FOOT - 660 + bobY, s = Math.sin(stepPh), cc = Math.cos(stepPh), foot = FOOT + 5, tilt = boil(1, .004) + s * .008;
  limb(x + 440, y + 260, x + 525, y + 380 + s * 14, x + 490, y + 495, 44); put(claw, x + 490, y + 505, 1.9 + s * .1);
  for (const [bx, k, c] of [[335, -s, -cc], [165, s, cc]]) { const lift = Math.max(0, c) * 34, fx = x + bx + k * 34; limb(x + bx + 10, y + 550, x + bx - 14 + k * 18, y + 602 - lift * .5, fx, foot - 26 - lift, 66); put(footSpr, fx - 10, foot - 18 - lift, -lift * .004); }
  put(bossSpr, x + BW / 2, y + BH / 2, tilt);
  // зубы в пасти-нуле
  const [mx, my] = [x + 353, y + 237], open = attack && attack.k === 'breath' ? 1 : chomp > 0 ? Math.abs(Math.sin(chomp * 9)) : .6 + .3 * Math.sin(P * 3), gap = 6 + open * 34; base();
  for (const sg of [-1, 1]) for (let i = -1; i <= 1; i++) { const e = i * 22, b = sg * (66 - Math.abs(i) * 9), tp = sg * gap * .5; poly(g, [[mx + e - 11, my + b + 4], [mx + e + 1, my + tp + 5], [mx + e + 12, my + b + 4]], 'rgba(20,4,12,.4)'); poly(g, [[mx + e - 11, my + b], [mx + e, my + tp], [mx + e + 11, my + b]], '#fff6df'); }
  // стрелки показывают настоящее время
  const ex = x + 235, ey = y + 92, d = new Date(now()), m = d.getMinutes() + d.getSeconds() / 60, h = d.getHours() % 12 + m / 60;
  for (const [a, l, w] of [[h * TAU / 12, 27, 8], [m * TAU / 60, 41, 5.5]]) for (const [o, c] of [[3, 'rgba(20,4,12,.35)'], [0, C.ink]]) { g.lineCap = 'butt'; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(ex - Math.sin(a) * 6, ey + Math.cos(a) * 6 + o); g.lineTo(ex + Math.sin(a) * l, ey - Math.cos(a) * l + o); g.stroke(); } poly(g, [[ex - 5, ey], [ex, ey - 5], [ex + 5, ey], [ex, ey + 5]], C.mustard);
  put(brow, ex, ey - 62 + (attack ? 10 : 0), boil(2, .03) - .04); put(partyHat, x + 338, y + 2, tilt * 2 + .1);
  let hx = x - 30 + s * 16, hy = y + 470 + cc * 12, el = [x - 20, y + 350];
  if (attack && attack.k === 'slam') { const p = Math.floor(attack.t * 12) / 12 / attack.T, up = clamp(p / .45, 0, 1), dn = clamp((p - .48) / .12, 0, 1), bk = clamp((p - .75) / .25, 0, 1); let ty = y + 470 - up * 480 + dn * 600; ty += (hy - ty) * bk; const tx = x - 30 - up * 10 - dn * 15; hx = tx + (hx - tx) * bk; hy = ty; el = [x - 25 - up * 25, y + 350 - up * 190 + dn * 180 * (1 - bk)]; }
  limb(x + 62, y + 255, el[0], el[1], hx, hy, 46); put(claw, hx, hy, 2.3 + s * .08, 1.2);
  if (attack && attack.k === 'beam' && attack.x) { base(); strip(ex - 8, ey, attack.x, attack.y + 8, 17, C.orange, C.cream); }
}
function drawCity(c) {
  const s = c.s;
  if (c.state === 1) { const [mx, my] = mouth(), p = Math.floor(c.dt * 14) / 14, e = p * p; put(ball(c), c.x + (mx - c.x) * e, c.y + (my - c.y) * e - Math.sin(p * Math.PI) * 90, e * 13, s * (1 - e * .7)); return; }
  const near = clamp(1 - (front - c.x) / 420, 0, 1), hop = Math.abs(Math.sin(P * (4 + near * 6) + c.ph)) * (3 + near * 7) + c.k * 18, x = c.x + c.ox + Math.sin(P * 1.3 + c.ph) * 4, y = c.y - hop, r = boil(c.id, .07 + near * .06) - c.k * .35;
  put(ball(c), x, y - 8 * s, r, s); put(guns[c.gun], x + (20 - c.rec * 6) * s, y + 7 * s, -.18 + r - c.rec * .14, s);
}
let tags = [], tagT = -9, hover = null;
function pickTags() { // подписи только у переднего края, чтобы не налезали друг на друга
  tagT = tG; tags = []; const max = VW < 700 ? 6 : 13, box = [], cand = CITIES.filter(c => !c.state && (c === mine || c === hover || front - c.x < 430)).sort((a, b) => (b === hover) - (a === hover) || (b === mine) - (a === mine) || a.dead - b.dead);
  for (const c of cand) { const w = tag(c).w - 6, b = [c.x - w / 2, c.y + 17, c.x + w / 2, c.y + 41]; if (b[2] > front - 6 && c !== hover) continue; if (box.some(o => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] + 18 && b[3] + 18 > o[1])) continue; box.push(b); tags.push(c); if (tags.length >= max) break; }
}
const flakes = Array.from({ length: 70 }, () => [Math.random(), Math.random(), rnd(1, .35), rnd(1, .4)]);
const dot = mk(16, 16, x => poly(x, disc(0, 0, 4.6, 4.6, 7, .1), '#fffaf0'), { rim: 0, sh: 1.2 });
function draw() {
  const target = clamp(front - VW * (wonT !== null ? .35 : VW < 900 ? .5 : .62), 0, W - VW); camX += ((camUser ?? target) - camX) * .25;
  const sx = shake * rnd(1, -1), sy = shake * rnd(1, -1); OX = (-camX + sx) * K; OY = (sy + LIFT) * K; base();
  const L = camX - 60, Rr = camX + VW + 60, vis = c => c.x > L && c.x < Rr, bg = im => { const k = im.width / W, a = Math.max(0, camX - 20), w = Math.min(W - a, VW + 40); g.drawImage(im, a * k, 0, w * k, im.height, a, -LIFT - Math.max(0, sy) - 1, w, H + LIFT + Math.abs(sy) + 3); };
  // под сорванной открыткой 2026-го лежит ночь 2027-го
  const tx = front + 225; if (tx < Rr) { bg(newW); g.lineJoin = 'round'; for (const [w, a] of [[46, .1], [30, .14], [16, .2]]) { g.strokeStyle = `rgba(8,8,24,${a})`; g.lineWidth = w; g.beginPath(); for (const e of tear) g.lineTo(tx + e[0] + 12, e[1]); g.stroke(); } poly(g, [[L - 40, -LIFT - 30], ...tear.map(e => [tx + e[0] + e[2], e[1]]), [L - 40, H + 30]], C.cream); }
  g.save(); g.beginPath(); g.moveTo(L - 40, -LIFT - 40); for (const e of tear) g.lineTo(Math.min(tx + e[0], Rr + 60), e[1]); g.lineTo(L - 40, H + 40); g.clip(); bg(oldW); g.restore();
  for (const c of order) if (c.state === 2 && vis(c)) put(half(c), c.x, c.y + 8, Math.sin(c.id) * .3, c.s);
  if (front - 200 < Rr) wonT === null ? drawBoss() : drawFallen();
  for (const p of pops) { const f = Math.floor(p.t * 12), a = [.15, .6, 1.18, .92, 1.05, 1], q = f < 6 ? a[f] : p.t > 1.8 ? Math.max(.1, 1 - (p.t - 1.8) * 3.2) : 1 + Math.sin(f) * .012; put(mush, p.x, p.y - 210 * q * 1.12, boil(7, .015), 1.12 * (.75 + .25 * q), 1.12 * q); }
  for (const c of order) if (c.state === 0 && vis(c)) drawCity(c);
  if (tG - tagT > .5) pickTags(); for (const c of tags) if (!c.state) put(tag(c), c.x, c.y + 31, Math.sin(c.id * 3) * .05);
  for (const c of order) if (c.state === 1) drawCity(c);
  for (const s of shots) if (s.type === 'laser') { base(); strip(s.x0, s.y0, s.tx, s.ty, 7 * (1 - s.t / s.T * .7), C.green, C.cream); } else put(missiles[s.type], s.x, s.y, s.type === 'grenade' ? Math.floor(s.t * 12) : Math.atan2(s.vy + s.gr * s.t, s.vx), s.type === 'nuke' ? 2.3 : 1);
  for (const p of parts) {
    const a = 1 - p.life / p.max; // 0 → 1
    if (p.mode === 1) put(p.s, p.x, p.y, Math.floor(p.r * 3) / 3, p.sz * Math.max(.2, Math.abs(Math.cos(p.r * 1.4))), p.sz * (a > .85 ? .6 : 1)); // конфетти кувыркается
    else if (p.mode === 2) { const f = Math.min(3, Math.floor(a * 4)); put(p.s, p.x, p.y, p.r + f * .35, p.sz * [.55, 1.1, .95, .5][f]); }
    else put(p.s, p.x, p.y, p.r, p.sz * [.6, 1, 1.12, .8, .4][Math.min(4, Math.floor(a * 5))]);
  }
  heroes.draw(P);
  base(); g.textAlign = 'center'; g.lineJoin = 'round';
  for (const p of texts) { const k = p.life > .92 ? .6 : p.life < .1 ? .5 : 1, c = Math.cos(p.r) * K * k, d = Math.sin(p.r) * K * k; g.setTransform(c, d, -d, c, p.x * K + OX, p.y * K + OY); g.font = `${p.size}px ${SHOW}`; g.lineWidth = p.size * .42; g.strokeStyle = 'rgba(25,8,20,.3)'; g.strokeText(p.s, 1, 4); g.strokeStyle = C.maroon; g.strokeText(p.s, 0, 0); g.fillStyle = p.col || C.cream; g.fillText(p.s, 0, 0); }
  const n = Math.floor(70 * quality), ox = OX, oy = OY; OX = OY = 0; for (let i = 0; i < n; i++) { const f = flakes[i], x = (((f[0] * VW - P * 60 * f[3] + Math.sin(P + i) * 12 - camX * .3) % VW) + VW) % VW; put(dot, x, (f[1] * (H + LIFT) + P * 62 * f[3]) % (H + LIFT), i, f[2]); } OX = ox; OY = oy;
}

/* ───────── интерфейс ───────── */
const pad = n => String(n).padStart(2, '0'), hms = ms => { const s = Math.max(0, Math.ceil(ms / 1000)); return [pad(Math.floor(s / 3600)), pad(Math.floor(s / 60) % 60), pad(s % 60)]; }, left = ms => hms(ms).join(':');
const set = (id, s) => { const e = $(id); if (e._s !== s) e.textContent = e._s = s; };
const plural = (n, a, b, c) => n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? b : c;
function say(s) { lastSay = tG; const e = $('toast'); e.textContent = s; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
let nz0;
function hud(alive, t) {
  set('alive', `Живы ${alive} из ${CITIES.length}`); const hp = wonT === null ? Math.max(1, Math.ceil(hpAt(t))) : 0, pc = hp ? Math.max(.01, Math.floor(hp / MAXHP * 1e4) / 100) : 0;
  set('hp', `HP ${num(hp)}`); set('pct', `HP ${pc.toLocaleString('ru', { minimumFractionDigits: 2 })}%`); set('mul', `Множитель ${mul(power)}`); set('dealt', `Нанесено урона: ${num(MAXHP - hp)}`); $('fill').style.transform = `scaleX(${hp / MAXHP})`;
  const d = new Date(t); set('mon', d.toLocaleDateString('ru', { month: 'long', year: 'numeric' }).replace(' г.', '')); set('day', String(d.getDate())); $('leaf').classList.toggle('new', d.getFullYear() > 2026);
  const fx = (front - camX) / VW; if (fx < .3) document.body.classList.add('r'); else if (fx > .4) document.body.classList.remove('r'); // босс дошёл до календаря: перевесить
  if (wonT !== null) { nz0 = null; set('nname', 'Никто'); set('nmore', '2027 повержен'); set('time', '00:00:00'); set('mine', t < myT ? 'Ты спасён' : 'Ты уже поглощён'); return; }
  const z = zones.find(z => z.t > t);
  if (z !== nz0) { nz0 = z; if (z) { const c = z.list.includes(mine) ? mine : z.list[0], n = z.list.length - 1; set('nname', c.name); set('nmore', country(c.cc) + (n ? ` и ещё ${n} ${plural(n, 'город', 'города', 'городов')}` : '')); } else { set('nname', 'Никто'); set('nmore', 'Больше никого не осталось'); } }
  set('time', left(z ? z.t - t : 0));
  set('mine', t < myT ? `Ты через ${left(myT - t)}` : 'Ты уже поглощён');
}
const pointer = { down: false, x: 0, cam: 0 };
cv.addEventListener('pointerdown', e => { pointer.down = true; pointer.x = e.clientX; pointer.cam = camX; cv.setPointerCapture(e.pointerId); tip(e); });
cv.addEventListener('pointermove', e => { if (pointer.down && W > VW + 1) camUser = clamp(pointer.cam - (e.clientX - pointer.x) / scale, 0, W - VW); tip(e); });
for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => pointer.down = false);
cv.addEventListener('pointerleave', () => { $('tip').style.display = 'none'; hover = null; });
function tip(e) {
  const x = e.clientX / scale + camX, y = e.clientY / scale - LIFT; let best = null, bd = 28; for (const c of CITIES) if (c.state !== 1) { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c; } }
  hover = best; const el = $('tip'); if (!best) { el.style.display = 'none'; return; }
  el.textContent = `${best.name}, ${country(best.cc)}: ` + (best.state ? 'поглощён' : wonT !== null ? 'спасён' : `продержится ещё ${left(best.t - now())}`); el.style.display = 'block'; el.style.left = clamp(e.clientX + 14, 4, innerWidth - el.offsetWidth - 4) + 'px'; el.style.top = Math.max(4, e.clientY - 48) + 'px';
}
function reset() { heroes.reset(); for (const c of CITIES) { c.state = 0; c.ox = c.vx = 0; } shots.length = parts.length = texts.length = pops.length = 0; tags = []; wonT = null; power = 1; $('act').hidden = false; $('dtitle').textContent = 'Вы погибли'; over = false; attack = null; camUser = null; $('death').classList.remove('on'); }
$('replay').onclick = () => { reset(); setSim(T0 - 36e5, (LAST - T0 + 36e5) / 60000); $('live').hidden = false; };
$('live').onclick = () => { reset(); simulated = false; speed = 1; $('live').hidden = true; };
if (simulated) $('live').hidden = false;

/* ───────── звук ───────── */
// Сэмплы синтезирует synth.js в отдельном потоке. Шины: field (бой и толпа, приглушается под ударами) и big (босс и большие взрывы)
let ac = null, sndOn = false, field, big, wet, master, roars = false, lastKill = -99, panic = 0, voices = 0;
const bank = {}, loops = {}, lastS = {}, cities = () => CITIES.reduce((n, c) => n + (c.state === 0), 0);
// имя: [громкость, пауза между повторами, доля эха, крупный ли звук]
const MIX = { step: [.62, .5, .3, 1], boom: [.13, .2, .3], rifle: [.085, .4, .2], mg: [.085, .45, .2], rocket: [.07, .45, .25], cannon: [.15, .45, .35], bow: [.06, .35, .1], laser: [.045, .7, .25], crackle: [.11, .7, .4], roar: [.34, 2.2, .45, 1], chomp: [.42, .22, .3, 1], scream: [.1, .24, .4], swing: [.28, .5, .2, 1], breath: [.24, 1, .35, 1], beam: [.17, 1, .3, 1], falling: [.1, 2, .4, 1], nuke: [1, 3, .5, 1], groan: [.24, 5, .4] };
const node = (v, to) => { const n = ac.createGain(); n.gain.value = v; n.connect(to); return n; };
const volume = () => { const v = +$('vol').value / 100; return v * v * 1.7; };
function initSound() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const clip = ac.createWaveShaper(), lim = ac.createDynamicsCompressor(), an = ac.createAnalyser(); an.fftSize = 32768;
  clip.curve = Float32Array.from({ length: 2049 }, (_, i) => { const x = i / 1024 - 1, a = Math.abs(x); return Math.sign(x) * (a < .6 ? a : .6 + .25 * Math.tanh((a - .6) / .25)); }); // мягкий потолок, выше 0.85 сигнал не поднимется
  lim.threshold.value = -5; lim.knee.value = 5; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .22;
  master = ac.createGain(); master.gain.value = volume(); lim.connect(clip).connect(master).connect(an).connect(ac.destination);
  field = node(1, lim); big = node(1, lim); wet = node(.6, lim); window.__audio = { ac, an, bank };
  const w = new Worker('../synth.js?v=7'); w.onmessage = ({ data: { name, v, sr } }) => {
    const mk = (ch, rate) => { const b = ac.createBuffer(ch.length, ch[0].length, rate); ch.forEach((a, i) => b.copyToChannel(a, i)); return b; };
    if (name === 'reverb') { const k = sr / ac.sampleRate, c = ac.createConvolver(); c.buffer = mk(v[0].map(a => Float32Array.from({ length: Math.floor((a.length - 1) / k) }, (_, i) => { const q = i * k, j = Math.floor(q); return a[j] + ((a[j + 1] || 0) - a[j]) * (q - j); })), ac.sampleRate); const old = wet; wet = node(1, c); c.connect(old); return; }
    bank[name] = v.map(ch => mk(ch, sr));
    if (['bed', 'crowd', 'wind'].includes(name)) { const s = ac.createBufferSource(); s.buffer = bank[name][0]; s.loop = true; loops[name] = node(0, field); s.connect(loops[name]); s.start(); }
  }; w.postMessage(0);
}
function duck(to, hold, back) { const g = field.gain, t = ac.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, .03); g.setTargetAtTime(1, t + hold, back); }
function snd(name, { x = null, v = 1, rate = 1, delay = 0, force = false } = {}) {
  if (!sndOn || !bank[name]) return; const [vol, gap, send, isBig] = MIX[name], t = ac.currentTime; if (!force && t - (lastS[name] ?? -9) < gap || voices > (isBig ? 34 : 24)) return; lastS[name] = t;
  const s = ac.createBufferSource(), a = ac.createGain(); s.buffer = pick(bank[name]); s.playbackRate.value = rate; a.gain.value = vol * v; s.connect(a);
  let o = a; if (x !== null && ac.createStereoPanner) { o = ac.createStereoPanner(); o.pan.value = clamp((x - camX) / VW * 2 - 1, -1, 1) * .7; a.connect(o); }
  o.connect(isBig ? big : field); const e = node(send, wet); o.connect(e); voices++; s.onended = () => { voices--; o.disconnect(); e.disconnect(); }; s.start(t + delay);
  if (name === 'nuke') duck(.1, 1.3, 1.1); else if (name === 'step') duck(.68, .16, .22); else if (name === 'roar' && !delay) duck(.55, .9, .4);
}
function ambience(alive) { // гомон тише, когда живых меньше, и громче, когда города едят
  if (!sndOn) return; const t = ac.currentTime, k = Math.sqrt(alive / CITIES.length), to = (n, v) => loops[n] && loops[n].gain.setTargetAtTime(v, t, .35); panic *= .98;
  to('crowd', alive ? .05 + .1 * k + .2 * panic : 0); to('bed', alive ? .07 + .1 * k : 0); to('wind', alive ? .03 : .25);
}
$('vol').value = localStorage.getItem('vol') ?? 60;
$('vol').oninput = () => { localStorage.setItem('vol', $('vol').value); if (ac) master.gain.setTargetAtTime(volume(), ac.currentTime, .03); };
$('snd').onclick = () => {
  if (!ac) initSound(); sndOn = !sndOn; sndOn ? ac.resume() : ac.suspend(); $('vol').hidden = !sndOn; const s = sndOn ? 'Выключить звук' : 'Включить звук'; $('snd').querySelector('span').textContent = s; $('snd').setAttribute('aria-label', s); $('sw').setAttribute('d', sndOn ? 'M16 8q4 4 0 8m3-11q7 7 0 14' : 'M16 9l5 6m0-6-5 6');
};
document.addEventListener('visibilitychange', () => { if (ac && sndOn) document.hidden ? ac.suspend() : ac.resume(); });

/* ───────── цикл: 24 кадра в секунду, позы на 12 ───────── */
let prev = performance.now(), hudT = 0, cost = 0, n = 0;
function frame(ts) {
  requestAnimationFrame(frame); const raw = (ts - prev) / 1000; if (raw < 1 / 24 - .004 && !(pointer.down && raw > .014)) return; prev = ts;
  const a = performance.now(), t = now(), alive = update(clamp(raw, 0, .09), t); draw(); if (ts - hudT > 100) { hudT = ts; hud(alive, t); ambience(alive); }
  cost += Math.max(performance.now() - a, raw < .25 ? (raw - .05) * 1000 : 0); if (++n === 48) { window.__ms = cost / n; window.__q = quality; if (window.__ms > 26 && quality > .45) { quality -= .25; if (quality < .7 && dpr > 1) resize(); } cost = n = 0; }
}
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(resize, 120); });
document.fonts.load(`20px ${SHOW}`, 'Я1'); document.fonts.load('700 13px "Golos Text"', 'Яa').then(() => CITIES.forEach(c => c.tag = null));
resize(); front = bossX(now());
heroes = Heroes({ C, g, mk, poly, disc, star, bar, put, base, strip, boom, confetti, part, quake, snd, rnd, pick, clamp, TAU, PUFF, BURST, flags, country, num, say, texts, pops, FOOT, CITIES,
  live: { now, power: () => power, powerAt, won: () => wonT !== null, sim: () => simulated, front: () => front, camX: () => camX, VW: () => VW, mouth, push: v => { push = Math.min(38, push + v); } } });
document.fonts.load('700 15px "Golos Text"', 'Яa').then(heroes.clearTags); setTimeout(heroes.clearTags, 4000);
camX = clamp(front - VW * .6, 0, W - VW); requestAnimationFrame(frame);
})();
