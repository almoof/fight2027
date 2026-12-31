// node tools/check.mjs [--flags]  — проверка данных, с --flags докачивает флаги
import fs from 'node:fs';
import '../cities.js';
const UN = 'af al dz ad ao ag ar am au at az bs bh bd bb by be bz bj bt bo ba bw br bn bg bf bi cv kh cm ca cf td cl cn co km cg cd cr ci hr cu cy cz dk dj dm do ec eg sv gq er ee sz et fj fi fr ga gm ge de gh gr gd gt gn gw gy ht hn hu is in id ir iq ie il it jm jp jo kz ke ki kw kg la lv lb ls lr ly li lt lu mg mw my mv ml mt mh mr mu mx fm md mc mn me ma mz mm na nr np nl nz ni ne ng kp mk no om pk pw pa pg py pe ph pl pt qa kr ro ru rw kn lc vc ws sm st sa sn rs sc sl sg sk si sb so za ss es lk sd sr se ch sy tj th tl tg to tt tn tr tm tv ug ua ae gb tz us uy uz vu ve vn ye zm zw'.split(' ');
const need = [...UN, 'va', 'ps', 'tw', 'xk'];
const have = new Set(CITIES.map(c => c.cc));
console.log('UN', UN.length, 'городов', CITIES.length, 'кодов', have.size);
console.log('нет стран:', need.filter(c => !have.has(c)), 'сверх списка:', [...have].filter(c => !need.includes(c)));
const dir = new URL('../flags/', import.meta.url);
if (process.argv.includes('--flags')) {
  fs.mkdirSync(dir, { recursive: true });
  await Promise.all([...have].map(async cc => {
    const f = new URL(cc + '.png', dir);
    if (fs.existsSync(f)) return;
    const r = await fetch(`https://flagcdn.com/w160/${cc}.png`);
    const b = Buffer.from(await r.arrayBuffer());
    if (!r.ok || b.readUInt32BE(0) !== 0x89504e47) return console.log('ОШИБКА флага', cc, r.status);
    fs.writeFileSync(f, b);
  }));
}
console.log('нет флагов:', [...have].filter(c => !fs.existsSync(new URL(c + '.png', dir))));
const z = {};
for (const c of CITIES) {
  new Intl.DateTimeFormat('en', { timeZone: c.tz });
  const t = midnight2027(c.tz);
  const s = new Intl.DateTimeFormat('sv', { timeZone: c.tz, dateStyle: 'short', timeStyle: 'medium' }).format(t);
  if (s !== '2027-01-01 00:00:00' && c.tz !== 'Africa/Casablanca') console.log('ПЛОХОЕ ВРЕМЯ', c.name, s);
  (z[t] ??= []).push(c.name);
}
for (const t of Object.keys(z).sort()) console.log(new Date(+t).toISOString().slice(5, 16), z[t].length, z[t].slice(0, 5).join(', '));
