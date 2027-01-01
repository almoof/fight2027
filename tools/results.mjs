// node tools/results.mjs <снимок.json>... : сводка битвы из сырых снимков -> results/data.json (id игроков не публикуются)
import fs from 'node:fs'; import '../cities.js';
const MAXHP = 1e13, TOTAL = 2.027e12, best = new Map();
for (const f of process.argv.slice(2)) for (const { id, s } of JSON.parse(fs.readFileSync(f)).raw) { let o; try { o = JSON.parse(s); } catch { continue; } const b = best.get(id) || { d: -1, t: 0 }; best.set(id, { ...(o.d > b.d ? o : b), t: Math.max(b.t || 0, o.t || 0) }); }
// времена гибели городов: те же правила, что в игре
const zm = new Map(); for (const c of CITIES) { c.t = midnight2027(c.tz, c.lon); if (!zm.has(c.t)) zm.set(c.t, []); zm.get(c.t).push(c); }
for (const [t, l] of zm) { l.sort((a, b) => b.lon - a.lon); l.forEach((c, i) => c.dead = t + i * Math.min(450, 16000 / l.length)); }
const T0 = Math.min(...zm.keys()), LAST = Math.max(...CITIES.map(c => c.dead)), ends = {}; for (const c of CITIES) ends[c.cc] = Math.max(ends[c.cc] || 0, c.dead);
const P = [...best.values()].sort((a, b) => b.d - a.d), heroes = P.reduce((s, p) => s + p.d, 0);
// метка t обновляется и при открытии страницы, поэтому момент победы взят из урона: на записи 09:01:41 сумма перешла 10 трлн
const won = Date.parse('2027-01-01T09:01:41Z'), cities = TOTAL * (won - T0) / (LAST - T0), alive = CITIES.filter(c => c.dead > won).sort((a, b) => a.dead - b.dead), fell = CITIES.filter(c => c.dead <= won).sort((a, b) => b.dead - a.dead);
const out = { maxhp: MAXHP, start: T0, end: LAST, won, heroesDamage: heroes, citiesDamage: Math.round(cities), multiplier: Math.min(10, CITIES.length / alive.length), citiesTotal: CITIES.length, countriesTotal: Object.keys(ends).length, countriesAlive: Object.values(ends).filter(t => t > won).length,
  players: P.map(p => ({ nick: p.n, country: p.c, hero: p.h, damage: p.d, countryFell: ends[p.c] <= won ? Math.round(ends[p.c]) : null })),
  cities: CITIES.sort((a, b) => a.dead - b.dead).map(c => ({ city: c.name, country: c.cc, midnight: c.t, saved: c.dead > won })), lastFallen: { city: fell[0].name, country: fell[0].cc, at: fell[0].t } };
fs.writeFileSync(new URL('../results/data.json', import.meta.url), JSON.stringify(out, null, 1)); console.log(JSON.stringify(out, null, 0), new Date(won).toISOString(), 'сумма', heroes + cities);
