'use strict';
// Все звуки битвы синтезируются здесь, в отдельном потоке: готовые сэмплы не используются
const SR = 32000, TAU = Math.PI * 2, R = Math.random, N = () => R() * 2 - 1, rr = (a, b) => a + R() * (b - a);
class BQ { // фильтр: lp, hp, bp
  constructor(t, f, q = .7) { this.t = t; this.x1 = this.x2 = this.y1 = this.y2 = 0; this.set(f, q); }
  set(f, q = this.q) { this.q = q; const w = TAU * Math.min(f, SR * .46) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; if (this.t === 'lp') { this.b1 = (1 - c) / a0; this.b0 = this.b2 = this.b1 / 2; } else if (this.t === 'hp') { this.b1 = -(1 + c) / a0; this.b0 = this.b2 = -this.b1 / 2; } else { this.b0 = al / a0; this.b1 = 0; this.b2 = -this.b0; } this.a1 = -2 * c / a0; this.a2 = (1 - al) / a0; }
  run(x) { const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
const make = (len, f) => { const a = new Float32Array(Math.round(len * SR)); for (let i = 0; i < a.length; i++) a[i] = f(i / SR, i); return a; };
const norm = (a, p = .9) => { let m = 0; for (const v of a) m = Math.max(m, Math.abs(v)); m = p / (m || 1); const e = Math.min(a.length, 400); for (let i = 0; i < a.length; i++) a[i] *= m * Math.min(1, (a.length - i) / e); return a; };
const mix = (o, a, at, v, wrap) => { let j = Math.round(at * SR); for (let i = 0; i < a.length; i++, j++) { if (j >= o.length) { if (!wrap) break; j -= o.length; } o[j] += a[i] * v; } };
const loopify = (a, x) => { const n = Math.round(x * SR), o = a.slice(0, a.length - n); for (let i = 0; i < n; i++) { const k = i / n; o[i] = a[i] * Math.sqrt(k) + a[o.length + i] * Math.sqrt(1 - k); } return o; };

// Взрыв: треск, рыхлое тело, басовый удар, осыпающиеся обломки, раскат
function explosion(len, size, bright = 1) {
  const lp = new BQ('lp', 4000), db = new BQ('bp', 1500, .8); let br = 0, ph = 0, gr = 0;
  return norm(make(len, (t, i) => {
    if (i % 32 === 0) lp.set(90 + 4200 * bright * Math.exp(-t * 7 / size), .7);
    const w = N(); br = (br + .035 * w) / 1.035; ph += (30 + 75 * Math.exp(-t * 11 / size)) / SR; if (R() < 260 * Math.exp(-t * 3 / size) / SR) gr = 1; gr *= .996;
    return Math.tanh(2.1 * (w * Math.exp(-t * 120) * .8 * bright + lp.run(w) * Math.exp(-t * 4.2 / size) * 1.5 + br * 4.5 * Math.exp(-t * 2.6 / size) + Math.sin(ph * TAU) * Math.exp(-t * 4.5 / size) * .95 + db.run(w) * gr * .5 * Math.min(1, t * 9)));
  }));
}
function gunBurst(n, gap, low) { // очередь с телом и эхом
  const o = new Float32Array(Math.round((n * gap + .7) * SR));
  for (let k = 0; k < n; k++) { const lp = new BQ('lp', low * rr(.9, 1.1)), tl = new BQ('lp', 650); let ph = 0; mix(o, make(.6, t => { const w = N(); ph += (62 + 110 * Math.exp(-t * 45)) / SR; return Math.tanh(2.6 * (w * Math.exp(-t * 260) * .55 + lp.run(w) * Math.exp(-t * 34) * 1.5 + Math.sin(ph * TAU) * Math.exp(-t * 27) * .9)) + tl.run(w) * Math.exp(-t * 8) * .32; }), k * gap + rr(0, .012), rr(.8, 1)); }
  return norm(o);
}
// Голос: гортанные импульсы через форманты гласных
const V = { a: [800, 1250, 2650], o: [500, 900, 2500], u: [340, 750, 2400], e: [540, 1800, 2550], i: [310, 2200, 2950] };
function voice(o, at, dur, pitch, vow, amp, { size = 1, rough = .05, trill = 0, wrap = false } = {}) {
  const f = [new BQ('bp', 500, 7), new BQ('bp', 1200, 9), new BQ('bp', 2600, 10)], n = Math.round(dur * SR), G = [1, .75, .4]; let ph = R(), jit = 0, j = Math.round(at * SR);
  for (let i = 0; i < n; i++, j++) {
    const k = i / n, t = i / SR; if (i % 48 === 0) { const p = Math.min(k, .9999) * (vow.length - 1), a = V[vow[Math.floor(p)]], b = V[vow[Math.floor(p) + 1] || vow[Math.floor(p)]], m = p % 1; for (let q = 0; q < 3; q++) f[q].set((a[q] + (b[q] - a[q]) * m) * size); jit = N() * rough; }
    ph += pitch(k, t) * (1 + jit) / SR; ph -= Math.floor(ph); const s = (1 - 2 * ph) + N() * .16; let y = 0; for (let q = 0; q < 3; q++) y += f[q].run(s) * G[q];
    let e = Math.min(1, t / .025, (dur - t) / Math.min(.12, dur * .4)); if (trill && t > trill && t < trill + .13) e *= .45 + .55 * Math.sin(t * TAU * 26);
    if (j >= o.length) { if (!wrap) break; j -= o.length; } o[j] += y * e * amp;
  }
}
function crowd(len, n) { // гомон: десятки людей выкрикивают своё вразнобой
  const L = new Float32Array(len * SR), Q = new Float32Array(len * SR), ks = Object.keys(V);
  for (let s = 0; s < n; s++) { const o = s % 2 ? L : Q, base = rr(130, 330), size = base > 230 ? rr(1.08, 1.25) : rr(.9, 1.05), amp = rr(.35, 1); let t = R() * 2, end = t + len - 1.2; while (t < end) { const syl = 2 + Math.floor(R() * 5), up = rr(1, 1.55); for (let k = 0; k < syl && t < end; k++) { const d = R() < .16 ? rr(.4, .8) : rr(.1, .24), p = base * up * rr(.9, 1.15); voice(o, t % len, d, q => p * (1.08 - q * .25), [ks[Math.floor(R() * 5)], ks[Math.floor(R() * 4)]], amp, { size, wrap: true }); t += d + rr(.02, .07); } t += rr(.15, .9); } }
  return [norm(L, .8), norm(Q, .8)];
}
function chorus(len, n, f) { return [0, 1].map(() => { const o = new Float32Array(Math.round(len * SR)); for (let i = 0; i < n; i++) f(o); return norm(o, .85); }); }
const ura = () => chorus(2.6, 17, o => { const b = rr(150, 330), d = rr(1.7, 2.2); voice(o, rr(0, .16), d, k => b * (k < .16 ? .85 + k * 2 : 1.25 - (k - .16) * .4), ['u', 'u', 'a', 'a', 'a', 'a', 'a', 'a', 'o'], rr(.5, 1), { size: b > 230 ? 1.15 : 1, trill: .24 }); });
const groan = () => chorus(2.3, 15, o => { const b = rr(130, 300); voice(o, rr(0, .22), rr(1.3, 1.9), k => b * (1.2 - k * .5), ['o', 'o', 'o', 'u'], rr(.5, 1), { size: b > 230 ? 1.15 : 1 }); });
const scream = i => { const o = new Float32Array(1.25 * SR), b = [430, 520, 330, 610, 270][i]; voice(o, 0, 1.2, (k, t) => b * (1 + .45 * Math.sin(Math.min(1, k * 1.5) * Math.PI) - k * .3) * (1 + .035 * Math.sin(t * TAU * 7)), i % 2 ? ['a', 'a', 'e', 'a'] : ['e', 'a', 'a', 'o'], 1, { size: i === 2 || i === 4 ? 1 : 1.18, rough: .09 }); for (let j = 0; j < o.length; j++) o[j] = Math.tanh(o[j] * 3); return norm(o); };
function roar(len, base, shape) { // рёв титана
  const f = [new BQ('bp', 260, 2.2), new BQ('bp', 620, 3), new BQ('bp', 1500, 3)], hs = new BQ('lp', 3600); let p1 = 0, p2 = 0, p3 = 0, jit = 0, br = 0;
  return norm(make(len, (t, i) => { const k = t / len, op = Math.sin(Math.min(1, k * 1.25) * Math.PI); if (i % 40 === 0) { jit = jit * .8 + N() * .06; f[0].set(210 + 260 * op); f[1].set(480 + 520 * op); f[2].set(1200 + 700 * op); } const w = N(), hz = base * shape(k) * (1 + jit); p1 = (p1 + hz / SR) % 1; p2 = (p2 + hz * 1.013 / SR) % 1; p3 = (p3 + hz * .5 / SR) % 1; br = (br + .05 * w) / 1.05; const am = .6 + .4 * Math.sin(t * TAU * 27 + jit * 9), s = ((1 - 2 * p1) + (1 - 2 * p2) + (1 - 2 * p3) * .8 + w * .9) * am; return hs.run(Math.tanh(3.2 * (f[0].run(s) * 1.3 + f[1].run(s) + f[2].run(s) * .55 + br * 1.4))) * Math.min(1, t / .09, (len - t) / .5); }));
}
const step = () => { const boom = explosion(1.1, .55, .16), cr = new BQ('bp', 900, .7), o = new Float32Array(1.3 * SR); let g = 0; mix(o, boom, 0, 1); mix(o, make(.5, t => { if (R() < 420 * Math.exp(-t * 8) / SR) g = 1; g *= .994; return cr.run(N()) * g * 1.4; }), .02, .55); return norm(o); };
const rip = len => { const b = new BQ('bp', 1900, .8); let g = 0, c = 0; return norm(make(len, t => { if (--c < 0) { c = rr(60, 420); g = R() < .45 ? .1 : rr(.4, 1); } return b.run(N()) * g * Math.min(1, t * 60) * (1 - t / len); })); };
const chomp = () => { const o = new Float32Array(1.1 * SR); mix(o, explosion(.5, .28, .55), 0, .9); mix(o, explosion(.45, .22, .8), .13, .7); mix(o, rip(.4), .03, .55); let p = 0; mix(o, make(.4, t => { p += (75 + 150 * Math.exp(-t * 9)) / SR; return Math.sin(p * TAU) * Math.sin(Math.min(1, t / .4) * Math.PI); }), .42, .7); return norm(o); };
function nuke() { // треск вспышки, удар, длинный раскат с отголосками
  const o = new Float32Array(6.5 * SR), lp = new BQ('lp', 500); let b = 0; mix(o, explosion(3.2, 2.3, 1.1), 0, 1); mix(o, explosion(2.6, 1.6, .35), .34, .6); mix(o, explosion(2.4, 1.6, .2), 1.15, .38);
  mix(o, make(6.4, (t, i) => { if (i % 64 === 0) lp.set(120 + 520 * Math.exp(-t * .9)); const w = N(); b = (b + .03 * w) / 1.03; return Math.tanh(lp.run(w + b * 5) * 2.2) * Math.min(1, t * 5) * Math.exp(-t * .62) * (.75 + .25 * Math.sin(t * 9 + Math.sin(t * 5.3) * 2)); }), .1, .75); return norm(o, .95);
}
const whoosh = (len, f0, f1, q = 1.2) => { const b = new BQ('bp', f0, q); let br = 0; return norm(make(len, (t, i) => { const k = t / len; if (i % 32 === 0) b.set(f0 * Math.pow(f1 / f0, k)); const w = N(); br = (br + .06 * w) / 1.06; return b.run(w + br * 3) * Math.pow(Math.sin(Math.pow(k, .55) * Math.PI), 1.3); })); };
const breath = () => { const a = new BQ('bp', 600, 2.2), b = new BQ('bp', 1500, 5), len = 2.1; let br = 0; return norm(make(len, (t, i) => { if (i % 32 === 0) { a.set(420 + 260 * Math.sin(t * 5) + t * 160); b.set(1300 + 500 * Math.sin(t * 7 + 1)); } const w = N(); br = (br + .05 * w) / 1.05; return Math.tanh(2 * (a.run(w) * 1.6 + b.run(w) * .7 + br)) * Math.min(1, t / .3, (len - t) / .6); })); };
const beam = () => { const a = new BQ('bp', 400, 1.6), z = new BQ('bp', 2600, 1.2), len = 1.5; let p = 0, q = 0; return norm(make(len, (t, i) => { const k = t / len; if (i % 32 === 0) a.set(260 + 1100 * k); const hz = 74 + 46 * k; p = (p + hz / SR) % 1; q = (q + hz * 1.507 / SR) % 1; const s = (1 - 2 * p) + (1 - 2 * q) * .7; return Math.tanh(2.4 * (a.run(s) * 1.5 + Math.sin(p * TAU) * .5) * (.7 + .3 * Math.sin(t * TAU * 33))) * Math.min(1, t / .25, (len - t) / .2) + z.run(N()) * .16 * Math.min(1, t / .3, (len - t) / .2); })); };
const falling = () => { let p = 0; return norm(make(1.9, t => { const k = t / 1.9; p += (1150 * Math.pow(.3, k) * (1 + .012 * Math.sin(t * 40))) / SR; return (Math.sin(p * TAU) + .25 * Math.sin(p * TAU * 2)) * Math.pow(k, .7) * Math.min(1, (1.9 - t) / .03) + N() * .05 * k; })); };
const bow = () => { let p = 0; const b = new BQ('bp', 700, 1); return norm(make(.45, t => { p += (105 + 70 * Math.exp(-t * 30)) / SR; return Math.sin(p * TAU + Math.sin(p * TAU * 2)) * Math.exp(-t * 16) + b.run(N()) * Math.exp(-Math.pow((t - .12) * 14, 2)) * .9; })); };
const laser = () => { let p = 0, q = 0; return norm(make(.5, t => { const f = 170 + 900 * Math.exp(-t * 13); p += f / SR; q += f * 1.5 / SR; return Math.tanh(1.6 * (Math.sin(p * TAU + 1.6 * Math.sin(q * TAU)))) * Math.exp(-t * 8) * Math.min(1, t * 300); })); };
const crackle = () => { const o = new Float32Array(1.3 * SR); mix(o, explosion(.8, .4, .9), 0, .8); for (let i = 0; i < 22; i++) { const b = new BQ('bp', rr(1200, 2600), 1); mix(o, make(.05, t => b.run(N()) * Math.exp(-t * 90)), .15 + R() * .9, rr(.4, 1.1)); } return norm(o); };
const wind = () => [0, 1].map(s => { const a = new BQ('bp', 300, 1.8); return norm(loopify(make(11, (t, i) => { if (i % 64 === 0) a.set(300 + 130 * Math.sin(t * .9 + s) + 70 * Math.sin(t * 2.3)); return a.run(N()) * (.65 + .35 * Math.sin(t * 1.14 + s * 2)); }), 1), .6); });
function bed(len) { // далёкий фронт: гул, канонада, очереди за горизонтом
  const boom = [explosion(2, 1.3, .2), explosion(1.8, 1, .28), explosion(2.2, 1.5, .14)], gun = [gunBurst(6, .1, 700), gunBurst(8, .085, 600)];
  return [0, 1].map(() => { let b = 0, c = 0; const o = loopify(make(len + 1, t => { const w = N(); b = (b + .02 * w) / 1.02; c = c * .997 + b * .003; return b * 1.7 * (.75 + .25 * Math.sin(t * 1.7)); }), 1), lp = new BQ('lp', 620); for (let i = 0; i < len * 2.2; i++) mix(o, boom[i % 3], R() * len, rr(.12, .5), true); for (let i = 0; i < len * 1.5; i++) mix(o, gun[i % 2], R() * len, rr(.08, .28), true); for (let i = 0; i < 2000; i++) lp.run(o[o.length - 2000 + i]); for (let i = 0; i < o.length; i++) o[i] = lp.run(o[i]); return norm(o, .8); });
}
const reverb = () => [0, 1].map(() => { const lp = new BQ('lp', 5000); const a = make(3, (t, i) => { if (i % 64 === 0) lp.set(350 + 3800 * Math.exp(-t * 2.2)); return lp.run(N()) * Math.exp(-t * 2.1) * Math.min(1, t * 40); }); for (const [t, v] of [[.09, 1.4], [.17, 1], [.31, .8]]) a[Math.round(t * SR)] += v; let e = 0; for (const v of a) e += v * v; e = 1 / Math.sqrt(e); return a.map(v => v * e); });
// name: список вариантов, каждый вариант: каналы. Порядок важен: сначала то, что нужно сразу
const BANK = {
  step: () => [step(), step()], boom: () => [explosion(1.5, .75), explosion(1.3, .6, .8), explosion(1.7, .9, .7)], rifle: () => [gunBurst(6, .19, 2100), gunBurst(6, .17, 1900)], mg: () => [gunBurst(7, .115, 1500), gunBurst(7, .125, 1350)],
  reverb: () => [reverb()], bed: () => [bed(12)], crowd: () => [crowd(9, 44)], roar: () => [roar(2, 62, k => .8 + .55 * Math.sin(k * Math.PI)), roar(1.7, 74, k => 1.25 - k * .5), roar(2.4, 52, k => .9 + .4 * Math.sin(k * 2.4))],
  rocket: () => [whoosh(.9, 350, 1500), whoosh(1, 1300, 380)], cannon: () => [explosion(.9, .42, .35)], bow: () => [bow()], laser: () => [laser()], crackle: () => [crackle()],
  chomp: () => [chomp(), chomp()], scream: () => [0, 1, 2, 3, 4].map(scream), swing: () => [whoosh(.75, 160, 700, .9)], breath: () => [breath()], beam: () => [beam()], falling: () => [falling()], nuke: () => [nuke()], ura: () => [ura()], groan: () => [groan()], wind: () => [wind()],
};
if (typeof WorkerGlobalScope !== 'undefined') onmessage = () => { for (const [name, f] of Object.entries(BANK)) { const v = f().map(a => Array.isArray(a) ? a : [a]); postMessage({ name, v, sr: SR }, v.flat().map(a => a.buffer)); } };
else globalThis.BANK = BANK;
