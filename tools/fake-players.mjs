// node tools/fake-players.mjs <комната> <секунды>: тестовые игроки, только для отдельной комнаты ?room=
import '../heroes/net.js';
const [room, sec] = [process.argv[2], +process.argv[3] || 60]; if (!room) throw 'нужна комната';
const P = [['Маша', 'ru', 'santa'], ['Pedro', 'br', 'penguin'], ['Oslo_Olaf', 'no', 'snowman'], ['Aigerim', 'kz', 'nut'], ['Луи', 'fr', 'champ']].map(([n, c, h], i) => ({ id: 'fee' + 'abcdef0123456'.slice(0, 12) + i, n, c, h, d: 1e9 * (i + 1) }));
const got = new Map(), net = Net.join(`ny-b7e41c${room}/`, (id, s) => { if (s && !id.startsWith('fee')) got.set(id, s); }, () => {}), end = Date.now() + sec * 1000;
const iv = setInterval(() => { for (const p of P) if (Math.random() < .6) { p.d += Math.random() < .2 ? 7e7 : 2e7; net.pub(p.id, JSON.stringify({ ...p, id: undefined, t: Date.now() })); } if (Date.now() > end) { clearInterval(iv); for (const p of P) net.pub(p.id, ''); console.log('видел игроков браузера:', [...got.values()]); setTimeout(() => process.exit(), 800); } }, 1300);
