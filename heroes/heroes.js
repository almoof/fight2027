'use strict';
// Герои посетителей: парят над головой 2027 и бьют его по нажатию
globalThis.Heroes = X => {
const { C, mk, poly, disc, star, bar, put, base, strip, boom, confetti, part, quake, snd, rnd, pick, clamp, TAU, PUFF, flags, country, num, say, live } = X;
const $ = id => document.getElementById(id), qs = new URLSearchParams(location.search);
const lerp = (a, b, k) => a + (b - a) * k, T = .62, W = '#fffaf0';
const face = (x, cx, cy, s = 1, brow = C.ink) => { for (const q of [-1, 1]) { poly(x, disc(cx + q * 6.5 * s, cy, 4.6 * s, 5.6 * s, 10), W); poly(x, disc(cx + q * 5.6 * s, cy + 1.4 * s, 2 * s, 2.5 * s, 7), C.ink); poly(x, [[cx + q * 12 * s, cy - 10 * s], [cx + q * 1.5 * s, cy - 5.5 * s], [cx + q * 1.5 * s, cy - 3 * s], [cx + q * 12 * s, cy - 7 * s]], brow); } };
const hero = (d, w = 120, h = 130) => mk(w, h, d, { rim: 2.8, sh: 4 });
const prop = (w, h, d) => mk(w, h, d, { rim: 2.2, sh: 3 });
const santaHat = (x, y, s = 1) => { x.save(); x.translate(0, y); x.scale(s, s); poly(x, [[-19, 0], [-6, -27], [25, -20], [16, -12], [19, 0]], C.red); poly(x, [[-22, 4], [-20, -4], [20, -5], [22, 3]], W); poly(x, disc(25, -17, 6, 6, 8, .1), W); x.restore(); };
const scarf = (x, y, c) => { poly(x, [[-19, y - 4], [19, y - 5], [18, y + 4], [-18, y + 5]], c); poly(x, [[7, y], [17, y], [20, y + 22], [9, y + 23]], c); };

/* ── рисунки ── */
const A = {
  tree: hero(x => { bar(x, C.wood, -6, 40, 12, 16); for (const [y, w, c] of [[42, 42, '#2a4f4b'], [18, 34, C.pine], [-6, 25, '#457a6b']]) poly(x, [[-w, y], [-w * .4, y + 5], [w * .3, y + 3], [w, y], [0, y - 42]], c); for (const [a, b, c] of [[-24, 34, C.red], [22, 36, C.mustard], [2, 40, C.orange], [-19, 10, C.cream], [20, 12, C.red]]) poly(x, disc(a, b, 5, 5, 9), c); x.save(); x.translate(0, -48); poly(x, star(5, 14, 6, .03), C.mustard); x.restore(); face(x, 0, 14); }),
  snowman: hero(x => { x.strokeStyle = C.wood; x.lineWidth = 4; x.beginPath(); x.moveTo(-18, 4); x.lineTo(-42, -12); x.moveTo(18, 4); x.lineTo(42, -14); x.stroke(); poly(x, disc(0, 34, 27, 24, 18), W); poly(x, disc(0, 4, 20, 19, 16), '#f3ead6'); for (const y of [0, 10, 28]) poly(x, disc(0, y, 3, 3, 7), C.ink); scarf(x, -10, C.red); }),
  head: prop(80, 80, x => { poly(x, disc(0, 8, 18, 17, 16), W); face(x, 0, 4); poly(x, [[0, 8], [21, 13], [0, 15]], C.orange); poly(x, [[-15, -7], [-12, -29], [12, -30], [15, -8]], C.ink); poly(x, [[-21, -5], [-20, -10], [20, -11], [21, -6]], C.ink); bar(x, C.red, -13.5, -15, 27, 5); }),
  flake: hero(x => { for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * TAU / 6); bar(x, C.ice, -4, 0, 8, 48); for (const y of [24, 36]) poly(x, [[0, y - 5], [-15, y + 9], [-11, y + 14], [0, y + 4], [11, y + 14], [15, y + 9]], '#c4d6dc'); x.restore(); } poly(x, disc(0, 0, 20, 20, 6, .02), W); face(x, 0, 1); }, 120, 120),
  grump: hero(x => { poly(x, star(19, 37, 31, .05).map(p => [p[0] * .9, p[1] + 16]), C.green); poly(x, disc(0, 26, 17, 15, 12), '#a9bd8b'); for (const q of [-1, 1]) { poly(x, disc(q * 9, 2, 8, 8, 10), C.mustard); poly(x, disc(q * 7, 3, 2.8, 3.6, 7), C.ink); poly(x, [[q * 20, -13], [q * 1, -3], [q * 2, 1], [q * 20, -8]], C.pine); } poly(x, [[-15, 17], [-6, 21], [6, 20], [18, 11], [9, 25], [-7, 26]], C.wine); santaHat(x, -18, .95); }),
  sack: prop(100, 100, x => { poly(x, [[-30, 34], [-36, 6], [-14, -20], [-19, -34], [19, -35], [13, -20], [36, 8], [29, 35]], C.wood); poly(x, [[-16, -23], [15, -24], [14, -17], [-15, -16]], C.mustard); poly(x, [[2, -8], [16, -3], [13, 11], [0, 7]], C.orange); }),
  santa: hero(x => { poly(x, [[-34, 54], [-28, 10], [0, 2], [28, 10], [34, 54]], C.red); poly(x, [[-35, 56], [-34, 47], [34, 46], [35, 55]], W); bar(x, C.ink, -31, 27, 62, 8); bar(x, C.mustard, -7, 25, 14, 12); poly(x, disc(0, -8, 20, 19, 14), '#f0c9a0'); poly(x, [[-21, -8], [-9, 0], [0, -3], [9, 0], [21, -8], [16, 15], [1, 29], [-15, 15]], W); face(x, 0, -9, .95, '#e9dcc2'); poly(x, disc(0, -1, 4), C.orange); santaHat(x, -22, 1.05); }),
  sled: prop(190, 110, x => { poly(x, [[-80, 4], [-62, -26], [-50, -2], [6, -4], [10, 20], [-72, 22]], C.red); poly(x, disc(-28, -18, 21, 19, 11, .08), C.wood); x.strokeStyle = C.mustard; x.lineWidth = 5; x.beginPath(); x.moveTo(-82, 32); x.lineTo(8, 32); x.quadraticCurveTo(22, 30, 18, 16); x.stroke(); poly(x, [[30, 8], [66, 4], [70, 20], [32, 22]], C.wood); for (const a of [34, 42, 60, 67]) bar(x, C.wood, a - 2, 20, 4, 16); poly(x, [[62, 6], [70, -16], [88, -12], [90, -4], [76, 4], [70, 14]], C.wood); poly(x, disc(90, -7, 4), C.red); x.strokeStyle = C.mustard; x.lineWidth = 3; x.beginPath(); x.moveTo(72, -15); x.lineTo(66, -34); x.moveTo(70, -25); x.lineTo(78, -33); x.moveTo(12, 6); x.lineTo(34, 10); x.stroke(); }),
  deer: hero(x => { x.strokeStyle = C.mustard; x.lineWidth = 6; for (const q of [-1, 1]) { x.beginPath(); x.moveTo(q * 10, -18); x.lineTo(q * 20, -52); x.moveTo(q * 15, -34); x.lineTo(q * 36, -44); x.moveTo(q * 12, -26); x.lineTo(q * 30, -24); x.stroke(); poly(x, [[q * 14, -10], [q * 40, -16], [q * 34, 0], [q * 16, 2]], C.wood); } poly(x, [[-22, -18], [22, -19], [25, 10], [15, 46], [-14, 47], [-25, 11]], '#a86c45'); poly(x, disc(0, 36, 17, 14, 12), '#d9a878'); face(x, 0, 2, 1.1); poly(x, disc(0, 28, 10, 9, 11), C.red); scarf(x, 52, C.teal); }),
  ginger: hero(x => { const c = '#b8743f'; poly(x, [[-12, 4], [-42, -6], [-46, 8], [-16, 24], [-26, 52], [-9, 56], [0, 34], [10, 56], [27, 51], [16, 23], [46, 7], [41, -7], [12, 4]], c); poly(x, disc(0, -20, 25, 24, 18), c); x.strokeStyle = W; x.lineWidth = 3; x.beginPath(); for (const [a, b] of [[-42, -2], [42, -2]]) { x.moveTo(a, b - 4); x.lineTo(a * .94, b + 5); x.lineTo(a * .84, b - 1); x.lineTo(a * .8, b + 9); } x.moveTo(-24, 46); x.lineTo(-12, 50); x.moveTo(24, 46); x.lineTo(12, 50); x.stroke(); for (const [y, k] of [[10, C.red], [22, C.teal]]) poly(x, disc(0, y, 4, 4, 8), k); face(x, 0, -21); x.beginPath(); x.moveTo(-10, -9); x.lineTo(-3, -5); x.lineTo(4, -6); x.lineTo(10, -10); x.stroke(); }),
  cane: prop(120, 270, x => { const p = new Path2D(); p.moveTo(-20, 118); p.lineTo(-20, -60); p.bezierCurveTo(-20, -124, 44, -124, 42, -62); x.lineWidth = 27; x.strokeStyle = W; x.stroke(p); x.strokeStyle = C.red; x.setLineDash([17, 19]); x.stroke(p); x.setLineDash([]); }),
  nut: hero(x => { bar(x, C.blue, -15, 40, 12, 18); bar(x, C.blue, 3, 40, 12, 18); poly(x, [[-24, 42], [-21, 10], [21, 9], [24, 42]], C.red); bar(x, C.mustard, -22, 28, 44, 6); for (const y of [16, 23, 37]) poly(x, disc(0, y, 2.6), C.mustard); poly(x, [[-19, 10], [-18, -22], [18, -23], [19, 9]], '#f0c9a0'); poly(x, [[-25, 6], [-22, -20], [-15, -20], [-16, 8]], W); poly(x, [[25, 5], [22, -21], [15, -21], [16, 8]], W); face(x, 0, -11, .95); poly(x, [[-19, -22], [-21, -56], [21, -57], [19, -23]], C.ink); bar(x, C.mustard, -20, -31, 40, 6); poly(x, disc(0, -45, 6, 6, 8), C.mustard); poly(x, [[-15, 2], [0, -3], [15, 2], [0, 4]], C.ink); }),
  jaw: prop(50, 34, x => { bar(x, W, -13, -6, 26, 5); poly(x, [[-13, -1], [13, -2], [7, 12], [-7, 12]], W); }),
  walnut: prop(44, 44, x => { poly(x, disc(0, 0, 14, 12, 12, .07), '#a86c45'); x.strokeStyle = C.wine; x.lineWidth = 2; x.beginPath(); x.moveTo(-13, 0); x.lineTo(-4, 3); x.lineTo(4, -2); x.lineTo(13, 1); x.stroke(); }),
  penguin: hero(x => { poly(x, [[-24, 14], [-44, 32], [-38, 40], [-20, 34]], C.ink); poly(x, [[24, 14], [44, 30], [39, 39], [20, 34]], C.ink); poly(x, disc(0, 6, 30, 46, 20, .02), C.ink); poly(x, disc(0, 18, 20, 32, 16, .02), W); for (const q of [-1, 1]) poly(x, [[q * 4, 50], [q * 22, 49], [q * 24, 57], [q * 3, 57]], C.orange); face(x, 0, -16, 1, C.mustard); poly(x, [[-9, -9], [9, -10], [0, 3]], C.orange); scarf(x, 8, C.plum); }),
  champ: hero(x => { poly(x, [[-19, 56], [-20, 4], [-8, -22], [-8, -44], [8, -44], [8, -22], [20, 4], [19, 56]], C.pine); poly(x, [[-10, -18], [-9, -46], [9, -47], [10, -19], [0, -12]], C.mustard); poly(x, [[-20, 8], [20, 7], [20, 40], [-19, 41]], C.cream); face(x, 0, 22); bar(x, C.red, -19, 34, 38, 4); }),
  cork: prop(44, 34, x => { poly(x, [[-12, -8], [2, -7], [2, 7], [-12, 8]], C.wood); poly(x, [[2, -10], [13, -8], [14, 8], [2, 10]], '#d9a878'); }),
  mandarin: hero(x => { poly(x, disc(0, 8, 41, 37, 22, .015), C.orange); for (let i = 0; i < 22; i++) poly(x, disc(rnd(30, -30), rnd(34, -12), 1.4, 1.4, 5), '#c85f2c'); poly(x, [[0, -26], [12, -46], [32, -44], [20, -28]], C.pine); bar(x, C.wood, -3, -38, 5, 13); face(x, 0, 5, 1.3); x.strokeStyle = C.wine; x.lineWidth = 3; x.beginPath(); x.moveTo(-9, 24); x.lineTo(0, 20); x.lineTo(10, 23); x.stroke(); }),
  segment: prop(56, 40, x => { poly(x, [[-21, -7], [-9, 2], [8, 2], [21, -8], [15, 8], [2, 14], [-13, 10]], C.orange); poly(x, [[-13, 0], [-7, 5], [6, 5], [13, -1], [9, 7], [-8, 8]], '#f3a55f'); }),
  olivier: hero(x => { poly(x, disc(0, 2, 38, 24, 16, .05), '#f5ecc9'); for (let i = 0; i < 20; i++) { const a = rnd(29, -29), b = rnd(-1, -17); i % 3 ? poly(x, [[a - 4, b - 4], [a + 4, b - 3], [a + 3, b + 4], [a - 4, b + 4]], [C.orange, '#d98a8a', C.mustard][i % 3]) : poly(x, disc(a, b, 4, 4, 7), C.green); } poly(x, [[-46, 4], [46, 3], [33, 42], [18, 50], [-18, 50], [-33, 42]], C.teal); bar(x, C.cream, -47, 1, 94, 6); face(x, 0, 25, 1.1); }),
};
A.items = [prop(34, 34, x => poly(x, disc(0, 0, 8, 8, 10), C.green)), prop(34, 34, x => poly(x, [[-8, -8], [8, -7], [7, 8], [-8, 8]], C.orange)), prop(34, 34, x => poly(x, [[-8, -7], [8, -8], [8, 8], [-7, 8]], '#d98a8a')), prop(34, 34, x => poly(x, [[-7, -8], [8, -8], [8, 7], [-8, 8]], C.mustard))];
A.orn = [C.red, C.mustard, C.plum, C.teal, C.orange].map(c => prop(44, 48, x => { poly(x, disc(0, 3, 12, 12, 14), c); bar(x, C.cream, -11, 0, 22, 4); bar(x, C.mustard, -4, -14, 8, 6); }));

/* ── характеры и атаки ── k: ход атаки 0..1, e: поза и цели на теле босса */
const fly = (s, p, x0, y0, q, arc, rot, sc = 1) => { if (p >= 0 && p < 1) put(s, lerp(x0, q[0], p), lerp(y0, q[1], p) - Math.sin(p * Math.PI) * arc, rot, sc); };
const back = k => Math.sin(clamp(k, 0, 1) * Math.PI);
const H = {
  tree: { n: 'Ёлка', d: 'Осыпает босса ёлочными шарами', hits: [.45, .55, .65, .75, .85], p: 1.1, k: 'party', s: ['bow', 1.2, .8], draw(k, e) { put(A.tree, e.x, e.y, e.r + (k >= 0 ? Math.sin(k * 45) * .22 : 0), e.s); if (k >= 0) A.orn.forEach((o, i) => fly(o, (k - .05 - i * .1) / .4, e.x, e.y, e.q[i], 60, k * 9, e.s * 1.2)); } },
  snowman: { n: 'Снеговик', d: 'Кидается собственной головой, и она возвращается', hits: [.5], p: 2.6, k: 'snow', s: ['swing', 1.3, 1], draw(k, e) { put(A.snowman, e.x, e.y + 10 * e.s, e.r, e.s); const hx = e.x, hy = e.y - 34 * e.s; if (k < 0) put(A.head, hx, hy, e.r * 2, e.s); else { const p = k < .5 ? k * 2 : 2 - k * 2; put(A.head, lerp(hx, e.q[0][0], p), lerp(hy, e.q[0][1], p) - back(p) * 90, k * TAU * 3, e.s * (1 + p * .8)); } } },
  flake: { n: 'Снежинка', d: 'Раскручивается и режет, как циркулярная пила', hits: [.38, .5, .62], p: 1.7, k: 'ice', s: ['breath', 1.9, .8], draw(k, e) { const p = k < 0 ? 0 : Math.min(1, back(k) * 1.15); put(A.flake, lerp(e.x, e.q[0][0], p), lerp(e.y, e.q[0][1], p), k < 0 ? e.t * .7 : k * 34, e.s * (1 + p * 1.1)); } },
  grump: { n: 'Зелёный ворчун', d: 'Роняет на голову мешок украденных подарков', hits: [.6], p: 3, k: 'party', s: ['falling', 2.6, 1], draw(k, e) { const j = k >= 0 && k < .3 ? -26 * back(k / .3) : 0; put(A.grump, e.x, e.y + j, e.r, e.s); if (k < 0) put(A.sack, e.x + 32 * e.s, e.y + 34 * e.s, .2, e.s * .55); else fly(A.sack, k / .6, e.x, e.y - 40, e.q[0], 150, k * 3, e.s * (.8 + k * 2.6)); } },
  santa: { n: 'Санта', d: 'Таранит босса упряжкой с оленем', hits: [.55], p: 3.2, k: 'fire', s: ['rocket', .8, 3], draw(k, e) { put(A.santa, e.x, e.y, e.r + (k >= 0 ? -.2 : 0), e.s); if (k >= 0) { const [tx, ty] = e.q[0]; if (k < .55) { const p = k / .55; put(A.sled, tx - 760 * (1 - p), ty - 260 * (1 - p) * (1 - p), .32 * (1 - p), 1.6); } else { const p = (k - .55) / .45; put(A.sled, tx + 90 * p, ty - 420 * p, -1.1 * p, 1.6 * (1 - p * .5)); } } } },
  deer: { n: 'Олень', d: 'Жжёт лазером из красного носа', hits: [.45, .6, .75], p: 1.6, k: 'fire', s: ['beam', 1.7, 1.3], draw(k, e) { put(A.deer, e.x, e.y, e.r, e.s); const nx = e.x, ny = e.y + 28 * e.s; if (k >= 0) { if (k > .38 && k < .85) { const p = (k - .38) / .47; base(); strip(nx, ny, lerp(e.q[0][0], e.q[1][0], p), lerp(e.q[0][1], e.q[1][1], p), 19, C.red, C.mustard); } put(X.BURST.fire[Math.floor(e.t * 12) % 3], nx, ny, e.t * 3, .14 + .3 * Math.min(1, k * 2.4)); } } },
  ginger: { n: 'Пряня', d: 'Лупит гигантской карамельной тростью', hits: [.5], p: 3.2, k: 'party', s: ['swing', 1, 1.4], draw(k, e) { if (k < 0) { put(A.cane, e.x + 40 * e.s, e.y - 4, .25 + e.r, e.s * .42); put(A.ginger, e.x, e.y, e.r, e.s); return; } const go = k < .35 ? k / .35 : k > .65 ? 1 - (k - .65) / .35 : 1, x = lerp(e.x, e.q[0][0] - 150, go), y = lerp(e.y, e.q[0][1] - 40, go), a = k < .35 ? -1.1 * go : lerp(-1.1, 1.45, clamp((k - .35) / .14, 0, 1)) * (k > .65 ? go : 1), c = .5 + .75 * go; put(A.cane, x + Math.sin(a) * 118 * c, y - Math.cos(a) * 118 * c, a, c); put(A.ginger, x, y, a * .3, e.s); } },
  nut: { n: 'Щелкунчик', d: 'Стреляет орехами из челюсти', hits: [.35, .57, .79], p: 1.7, k: 'fire', s: ['cannon', 1.4, 1.1], draw(k, e) { const o = k >= 0 && k < .8 ? Math.max(0, Math.sin(k * TAU / .22 * 1)) * 11 : 0; put(A.jaw, e.x, e.y + (9 + o) * e.s, 0, e.s); put(A.nut, e.x, e.y - o * .4, e.r, e.s); put(A.jaw, e.x, e.y + (9 + o) * e.s, 0, e.s * .95); if (k >= 0) for (let i = 0; i < 3; i++) fly(A.walnut, (k - .1 - i * .22) / .25, e.x, e.y + 12, e.q[i], 24, k * 14, e.s * 1.5); } },
  penguin: { n: 'Пингвин', d: 'Влетает пузом вперёд, как торпеда', hits: [.5], p: 2.9, k: 'ice', s: ['rocket', 1.3, 3], draw(k, e) { if (k < 0) { put(A.penguin, e.x, e.y, e.r, e.s); return; } const [tx, ty] = e.q[0]; if (k < .5) { const p = k * 2, a = Math.atan2(ty - e.y + 330 * (p - .45), tx - e.x) + Math.PI / 2; put(A.penguin, lerp(e.x, tx, p), lerp(e.y, ty, p) - back(p) * 110, a, e.s * (1 + p * .5)); part(pick(PUFF.dust), lerp(e.x, tx, p), lerp(e.y, ty, p) - back(p) * 110, 0, 0, .35, .3, { mode: 3 }); } else { const p = k * 2 - 1; put(A.penguin, lerp(tx, e.x, p), lerp(ty, e.y, p) - back(p) * 170, p * TAU * 2, e.s * (1.5 - p * .5)); } } },
  champ: { n: 'Шампанское', d: 'Стреляет пробкой и заливает пеной', hits: [.48, .64, .8], p: 1.7, k: 'snow', s: ['crackle', 1.3, 1.8], draw(k, e) { const [tx, ty] = e.q[0], a = Math.atan2(ty - e.y, tx - e.x) + Math.PI / 2; if (k < 0) { put(A.champ, e.x, e.y, e.r, e.s); put(A.cork, e.x, e.y - 52 * e.s, -Math.PI / 2, e.s * .9); return; } const r = k < .33 ? Math.sin(k * 90) * .2 : k < .92 ? a : a * (1 - k) * 8, nx = e.x + Math.sin(r) * 48 * e.s, ny = e.y - Math.cos(r) * 48 * e.s; if (k > .4 && k < .9) { base(); strip(nx, ny, tx, ty, 24, W, C.mustard); part(pick(PUFF.dust), tx + rnd(50, -50), ty + rnd(30, -30), rnd(60, -60), 90, .6, .6, { mode: 3 }); } put(A.champ, e.x + (k < .33 ? Math.sin(k * 130) * 7 : 0), e.y, r, e.s); fly(A.cork, (k - .33) / .15, nx, ny, e.q[0], 0, a - Math.PI / 2, e.s * 1.7); } },
  mandarin: { n: 'Мандарин', d: 'Разлетается на дольки-бумеранги', hits: [.42, .5, .58], p: 1.8, k: 'fire', s: ['swing', 1.6, 1], draw(k, e) { if (k < 0 || k > .94) { put(A.mandarin, e.x, e.y, e.r, e.s); return; } for (let i = 0; i < 7; i++) { const p = back(k), b = i * TAU / 7 + k * 7; put(A.segment, lerp(e.x, e.q[0][0], p) + Math.cos(b) * (30 + 75 * p), lerp(e.y, e.q[0][1], p) + Math.sin(b) * (30 + 55 * p), b + k * 12, e.s * (1 + p * .5)); } } },
  olivier: { n: 'Оливье', d: 'Опрокидывает на босса целый таз салата', hits: [.5, .63, .76], p: 1.7, k: 'green', s: ['step', 1.6, .5], draw(k, e) { const [tx, ty] = e.q[0], p = k < 0 ? 0 : k < .25 ? k * 4 : k > .75 ? 4 - k * 4 : 1; put(A.olivier, e.x, e.y - 30 * p, e.r + p * 2.5, e.s); if (k > .2) for (let i = 0; i < 16; i++) { const q = (k - .2 - i * .025) / .33; if (q > 0 && q < 1) put(A.items[i % 4], lerp(e.x, tx + (i % 5 - 2) * 45, q), lerp(e.y + 20, ty + (i % 3 - 1) * 30, q * q), i + k * 9, e.s * 1.5); } } },
};
const KEYS = Object.keys(H);

/* ── страны: герой жив, пока жив хоть один её город ── */
const ends = {}; for (const c of X.CITIES) ends[c.cc] = Math.max(ends[c.cc] || 0, c.dead);
const okC = cc => live.now() < ends[cc];
const names = Object.fromEntries(Object.keys(ends).map(cc => [cc, country(cc)]));

/* ── сеть и состояние ── */
const START = Date.UTC(2026, 11, 31, 16), MAX = 1.5e8, BAD = /ху[йеяёи]|п[иi1]зд|[её]б[аоу]|бля[дт]|пид[оа]р|fuck|nigg|cunt|гитлер|hitler/i;
const clean = s => String(s).replace(/[^\p{L}\p{N} _.\-!]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 14);
const store = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch { return null; } };
const ROOM = `ny-b7e41c${(qs.get('room') || '').replace(/\W/g, '')}/`, SK = 'hero' + ROOM;
const all = new Map(); let sum = 0, lastT = 0, net = null, me = store(SK), joined = false, dirty = false, sent = 0, conns = 0;
if (!me || !/^[a-f0-9]{16}$/.test(me.id)) me = { id: Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join(''), n: '', c: '', h: pick(KEYS), d: 0 };
const cap = () => Math.max(1e9, (Date.now() - START) / 1000 * MAX * live.powerAt(Date.now())); // больше человек накликать не успеет
function take(id, s, retained, cached) {
  if (!/^[a-f0-9]{16}$/.test(id) || !s) return; let o; try { o = JSON.parse(s); } catch { return; }
  if (!o || typeof o.d !== 'number' || !(o.d >= 0) || o.d > cap() || !H[o.h] || !ends[o.c] || typeof o.n !== 'string') return;
  const n = clean(o.n); if (!n) return; const old = all.get(id); if (!old && all.size > 4000) return;
  if (id === me.id) { if (o.d > me.d) { me.d = Math.floor(o.d); store(SK, me); } return; }
  const r = old || { id, d: 0, seen: 0, t: 0 }, gain = Math.floor(o.d) - r.d; if (gain < 0 && !cached) { if (!retained && !r.hid) r.seen = Date.now(); return; }
  if (+o.t && o.t < Date.now() + 5000) lastT = Math.max(lastT, +o.t);
  Object.assign(r, { n: BAD.test(n) ? 'Герой' : n, c: o.c, h: o.h, d: r.d + Math.max(0, gain) }); sum += Math.max(0, gain); all.set(id, r);
  const fresh = !retained && !cached || Math.abs(Date.now() - (+o.t || 0)) < 70000 && !cached; if (fresh) r.seen = Date.now();
  if (old && !retained && !cached && gain > 0) { const a = actors.get(id); if (a) volley(a, gain); }
}
function publish(force) {
  if (!joined || live.sim() || !net || live.won() && !dirty) return; const t = Date.now(); if (!force && !(dirty && t - sent > 1500) && t - sent < 25000) return;
  if (net.pub(me.id, JSON.stringify({ n: me.n, c: me.c, h: me.h, d: Math.floor(me.d), t })).some(Boolean)) { sent = t; dirty = false; }
}
function connect() {
  for (const o of store('top' + ROOM) || []) take(o.id, JSON.stringify(o), true, true);
  net = Net.join(ROOM, (id, s, r) => take(id, s, r), () => { const n = net ? net.online() : 1; if (n > conns) publish(true); conns = n; board(); });
  // если брокер забыл лидеров, их восстановит любой, кто видел топ раньше
  const known = new Set([...all.keys()]); setTimeout(() => { if (!net.online() || live.sim()) return; for (const id of known) { const r = all.get(id); if (!r.seen && Math.random() < .3) net.pub(id, JSON.stringify({ n: r.n, c: r.c, h: r.h, d: r.d, t: 0 })); } }, 20000);
}

/* ── актёры на сцене ── */
const actors = new Map(); let tick = 0, simD = 0, slotsT = 0, ready = 0;
const actor = r => ({ r, x: live.front() + 215, y: -120, ph: rnd(TAU), eat: -1, hits: [], s: .1 });
// каждый удар живёт сам по себе, поэтому можно бить сколько угодно подряд
function strike(a, dmg, crit) {
  const f = live.front(), own = a.r === me; if (a.hits.length >= (own ? 9 : 4)) a.hits.shift();
  a.hits.push({ t: 0, n: 0, dmg, crit, q: Array.from({ length: 5 }, () => [f + rnd(370, 40), X.FOOT - rnd(520, 250)]) });
  const [n, rate, v] = H[a.r.h].s; snd(n, { x: a.x, rate: rate * rnd(1.08, .92), v: v * (own ? 1.6 : .8), force: own && loud() });
}
let loudT = 0; const loud = () => { const t = performance.now(); if (t - loudT < 130) return false; loudT = t; return true; };
function volley(a, gain) { // чужой урон приходит пачкой раз в полторы секунды, показываем его серией ударов
  const u = live.power(), n = clamp(Math.round(gain / 16e6 / u), 1, 5); for (let i = 0; i < n; i++) setTimeout(() => { if (actors.get(a.r.id) === a && a.eat < 0) strike(a, gain / n, gain / n > 6e7 * u ? 1 : 0); }, i * 230);
}
function attack() {
  if (!joined || live.won() || !okC(me.c)) return; const a = actors.get(me.id), t = performance.now(); if (!a || a.eat >= 0 || t - ready < 60) return; ready = t; // 60 мс только против автокликеров
  const q = Math.random(), crit = q < .015 ? 2 : q < .135 ? 1 : 0, d = Math.floor(rnd(16e6, 8e6) * [1, 4, 20][crit] * live.power());
  if (live.sim()) simD += d; else { me.d = Math.min(me.d + d, Math.max(me.d, cap())); lastT = Date.now(); dirty = true; }
  strike(a, d, crit); mineText();
  const b = $('atk'); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go');
}
function update(dt) {
  if ((slotsT -= dt) < 0) { slotsT = .5; cast(); }
  const f = live.front(), slim = live.VW() < 700, lo = Math.max(live.camX() + (slim ? 225 : 55), f - 170), hi = Math.min(live.camX() + live.VW() - 60, f + 500), list = [...actors.values()], n = list.length, mid = clamp(f + 200, lo + Math.min(170, (hi - lo) / 2), hi - Math.min(170, (hi - lo) / 2)), gap = Math.min(98, (hi - lo) / Math.max(2, n)); let i = 0;
  for (const a of list) {
    const own = a.r === me, j = own ? 0 : Math.ceil(++i / 2) * (i % 2 ? -1 : 1) * 1.05, tx = clamp(mid + j * gap, lo, hi), ty = (own ? 8 : -2 + Math.abs(j) * 22) + (slim ? 52 : 0), z = own ? 1.12 : .78, k = Math.min(1, dt * 4); a.x += (tx - a.x) * k; a.y += (ty - a.y) * k; a.s += (z - a.s) * k;
    if (a.eat >= 0) { a.eat += dt; if (a.eat > 1) { actors.delete(a.r.id); const [mx, my] = live.mouth(); boom(mx, my, 1.6, 'party'); confetti('party', mx, my, 16, 360); snd('chomp'); if (own) fallen(); } continue; }
    const h = H[a.r.h];
    for (const b of a.hits) {
      b.t += dt; while (b.n < h.hits.length && b.t / T >= h.hits[b.n]) {
        const q = b.q[b.n], big = 1 + b.crit * .8, busy = a.hits.length > 3; boom(q[0], q[1], h.p * big * .8, h.k); confetti(h.k, q[0], q[1], own ? busy ? 4 : 9 : 3, 300 * big); quake(own ? 5 + b.crit * 6 : 2); live.push(own ? 7 * big : 2); snd('boom', { x: q[0], v: own ? 2 + b.crit : .8, rate: rnd(.9, .65), force: own && loud() });
        if (++b.n < h.hits.length) continue;
        if (own || X.texts.length < 12) { while (X.texts.length > 16) X.texts.shift(); X.texts.push({ s: `${b.crit === 2 ? 'МЕГАКРИТ ' : b.crit ? 'КРИТ ' : ''}-${own ? num(b.dmg) : short(b.dmg)}`, x: clamp(q[0], live.camX() + 170, live.camX() + live.VW() - 170), y: q[1] - 40, size: own ? 27 + b.crit * 8 : 16, life: 1.15, r: rnd(.1, -.1), col: b.crit ? C.mustard : C.cream }); }
        if (b.crit && own) { snd('crackle', { force: loud(), v: 3 }); if (b.crit === 2) { X.pops.push({ x: q[0], y: X.FOOT + 10, t: 0 }); snd('nuke', { v: .6 }); say('Мегакрит!'); } }
      }
    }
    a.hits = a.hits.filter(b => b.t < T);
  }
  publish(); if (dirty && tick++ % 24 === 0) store(SK, me);
}
function cast() { // кто сейчас на сцене: я и самые сильные из тех, кто онлайн
  const t = Date.now(), max = live.VW() < 700 ? 4 : 10, on = live.sim() ? [] : [...all.values()].filter(r => t - r.seen < 70000 && okC(r.c)).sort((a, b) => b.d - a.d).slice(0, max), want = new Set(on.map(r => r.id)); if (joined) want.add(me.id);
  if (joined && !actors.has(me.id)) actors.set(me.id, actor(me)); for (const r of on) if (!actors.has(r.id)) actors.set(r.id, actor(r));
  for (const [id, a] of actors) if (a.eat < 0) { if (!okC(a.r.c)) { a.eat = 0; snd('scream', { x: a.x }); } else if (!want.has(id)) actors.delete(id); }
}
const tags = new Map();
function tag(r) { const key = r.n + r.c + (r === me); if (tags.has(key)) return tags.get(key); if (tags.size > 80) tags.clear(); const g = X.g; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.font = '700 15px "Golos Text",sans-serif'; const w = g.measureText(r.n).width + 42; g.restore(); const s = mk(w + 12, 36, x => { poly(x, [[-w / 2, -12], [w / 2, -11], [w / 2 - 1, 12], [-w / 2 + 1, 11]], r === me ? C.mustard : C.cream); const im = flags[r.c]; if (im && im.complete && im.naturalWidth) x.drawImage(im, -w / 2 + 7, -7, 21, 14); x.fillStyle = C.ink; x.font = '700 15px "Golos Text",sans-serif'; x.textBaseline = 'middle'; x.fillText(r.n, -w / 2 + 33, .5); }, { rim: 0, sh: 2 }); tags.set(key, s); return s; }
function draw(P) {
  const list = [...actors.values()].sort((a, b) => (a.r === me) - (b.r === me));
  for (const a of list) {
    if (a.eat >= 0) { const [mx, my] = live.mouth(), p = Math.floor(a.eat * 12) / 12, e = p * p, s = a.s * (1 - e * .7); H[a.r.h].draw(-1, { x: lerp(a.x, mx, e), y: lerp(a.y, my, e), r: e * 9, s, t: P, q: [[mx, my], [mx, my]] }); continue; }
    const e = { x: a.x, y: a.y + Math.sin(P * 2.2 + a.ph) * 7, r: Math.sin(P * 1.7 + a.ph) * .07, s: a.s, t: P, q: Array(5).fill([live.front() + 200, X.FOOT - 300]) }, h = H[a.r.h]; if (!a.hits.length) h.draw(-1, e);
    for (const b of a.hits) h.draw(Math.min(.999, Math.floor(b.t * 24) / 24 / T), { ...e, q: b.q });
    put(tag(a.r), a.x, a.y - 66 * a.s - 12, Math.sin(a.ph) * .04, a.r === me ? 1.05 : .85);
  }
}

/* ── интерфейс ── */
const short = d => d >= 1e12 ? (d / 1e12).toFixed(2).replace('.', ',') + ' трлн' : d >= 1e9 ? (d / 1e9).toFixed(1).replace('.', ',') + ' млрд' : d >= 1e6 ? (d / 1e6).toFixed(1).replace('.', ',') + ' млн' : num(d);
const el = (t, c, s) => { const e = document.createElement(t); if (c) e.className = c; if (s !== undefined) e.textContent = s; return e; };
function ranking() { const l = [...all.values()]; if (me.d > 0 && me.n && !live.sim()) l.push(me); return l.sort((a, b) => b.d - a.d); }
function board() {
  const l = ranking(), t = Date.now(), n = [...all.values()].filter(r => t - r.seen < 70000).length + (joined && !live.sim()), pos = l.indexOf(me), show = l.slice(0, innerWidth < 760 ? 6 : 8); if (pos >= show.length) show[show.length - 1] = me;
  $('rows').replaceChildren(...show.map(r => { const d = el('li', r === me ? 'mine' : ''); if (!okC(r.c)) d.classList.add('dead'); const im = el('img'); im.src = `../flags/${r.c}.png`; im.alt = names[r.c]; d.append(el('span', 'pos', l.indexOf(r) + 1), im, el('span', 'nick', r.n), el('b', '', short(r.d))); return d; }));
  $('empty').hidden = !!l.length; $('empty').textContent = net && net.online() ? 'Пока никто не ударил. Будь первым.' : 'Подключаемся к общему топу…'; $('online').textContent = net && net.online() ? `Героев в бою: ${n}` : 'Нет связи с топом';
  if (Math.random() < .2) store('top' + ROOM, l.slice(0, 20).map(({ id, n, c, h, d }) => ({ id, n, c, h, d })));
}
function mineText() { $('mydmg').textContent = live.sim() ? `Урон в повторе: ${short(simD)}` : `Твой урон: ${short(me.d)}`; }
let hSel = H[me.h] ? me.h : pick(KEYS);
function openForm(note) {
  const guess = okC(me.c) ? me.c : (X.CITIES.find(c => c.tz === Intl.DateTimeFormat().resolvedOptions().timeZone) || {}).cc, sel = $('fcc');
  sel.replaceChildren(...Object.keys(names).sort((a, b) => names[a].localeCompare(names[b], 'ru')).map(cc => { const o = el('option', '', names[cc] + (okC(cc) ? '' : ' (поглощена)')); o.value = cc; o.disabled = !okC(cc); return o; }));
  sel.value = guess && okC(guess) ? guess : ''; if (!sel.value) { const f = Object.keys(names).find(okC); if (!f) return; sel.value = f; }
  $('fnick').value = me.n || 'Герой ' + Math.floor(rnd(9999, 100)); $('fnote').textContent = note || 'Герой живёт, пока держится хоть один город его страны.'; choose(hSel); $('form').showModal();
}
function choose(k) { hSel = k; for (const b of $('grid').children) b.setAttribute('aria-pressed', b.dataset.k === k); $('hdesc').textContent = `${H[k].n}. ${H[k].d}.`; }
$('grid').append(...KEYS.map(k => { const b = el('button'), c = el('canvas'); b.type = 'button'; b.dataset.k = k; c.width = c.height = 132; const x = c.getContext('2d'), s = A[k], z = 132 / Math.max(s.w, s.h); x.translate(66, 66 + (k === 'snowman' ? 14 : 0)); if (k === 'snowman') x.scale(.86, .86); x.drawImage(s.c, -s.w * z / 2, -s.h * z / 2, s.w * z, s.h * z); if (k === 'snowman') x.drawImage(A.head.c, -40 * z, -83 * z, 80 * z, 80 * z); b.append(c, el('span', '', H[k].n)); b.onclick = () => choose(k); return b; }));
$('fgo').onsubmit = e => {
  e.preventDefault(); const n = clean($('fnick').value), c = $('fcc').value; if (!n || BAD.test(n)) { $('fnote').textContent = n ? 'Такой ник не подойдёт, придумай другой.' : 'Напиши ник буквами или цифрами.'; $('fnick').focus(); return; } if (!okC(c)) { $('fnote').textContent = 'Эту страну 2027 уже поглотил. Выбери живую.'; return; }
  Object.assign(me, { n, c, h: hSel }); joined = true; if (!live.sim()) store(SK, me); actors.delete(me.id); $('form').close(); shown(); cast(); publish(true); board(); snd('swing', { force: true }); say(`${n} вступает в бой`);
};
$('fclose').onclick = () => $('form').close();
function shown() { $('join').hidden = joined; $('fight').hidden = !joined; const c = $('atkc'), x = c.getContext('2d'), s = A[me.h]; x.clearRect(0, 0, 96, 96); const z = 96 / Math.max(s.w, s.h); x.drawImage(s.c, 48 - s.w * z / 2, 48 - s.h * z / 2, s.w * z, s.h * z); if (me.h === 'snowman') x.drawImage(A.head.c, 48 - 40 * z, 48 - 86 * z, 80 * z, 80 * z); mineText(); }
function fallen() { const cc = me.c; joined = false; shown(); const any = Object.keys(names).some(okC); if (any) openForm(`${names[cc]}: последний город пал, и твой герой вместе с ним. Урон сохранён: встань за другую страну.`); else $('join').hidden = true; }
$('join').onclick = () => openForm(); $('change').onclick = () => openForm();
$('atk').addEventListener('pointerdown', e => { if (e.button === 0) { e.preventDefault(); attack(); } }); $('atk').addEventListener('click', e => { if (e.detail === 0) attack(); });
addEventListener('keydown', e => { if (e.code === 'Space' && !e.repeat && joined && !$('form').open && !/INPUT|SELECT|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); attack(); } });
$('topbtn').onclick = () => { $('top').hidden = !$('top').hidden; $('topbtn').setAttribute('aria-expanded', !$('top').hidden); };
if (innerWidth < 1150) { $('top').hidden = true; $('topbtn').setAttribute('aria-expanded', false); }
addEventListener('pagehide', () => { if (dirty) store(SK, me); publish(true); }); connect(); if (me.n && H[me.h] && okC(me.c)) { joined = true; } shown(); board(); setInterval(board, 1500);
return { update, draw, last: () => lastT, won: () => { publish(true); if ($('form').open) $('form').close(); },
  // в повторе общий урон растёт так, будто его наносили равномерно
  total: t => live.sim() ? (sum + me.d) * clamp((t - START) / Math.max(1, (lastT || Date.now()) - START), 0, 1) + simD : sum + me.d, best: () => { const r = ranking()[0]; return r ? `Главный герой битвы: ${r.n} (${names[r.c]}), ${short(r.d)} урона. ` : ''; }, reset: () => { actors.clear(); simD = 0; setTimeout(mineText); }, clearTags: () => tags.clear() };
};
