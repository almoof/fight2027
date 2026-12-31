// node tools/net-check.mjs: видит ли второй игрок сохранённое состояние первого на обоих брокерах
import '../heroes/net.js';
const room = 'chk' + Math.random().toString(36).slice(2, 10) + '/', T = performance.now(), ms = () => Math.round(performance.now() - T), sleep = t => new Promise(r => setTimeout(r, t));
const a = Net.join(room, (id, s, r) => console.log(ms(), 'A получил', id, s, 'retain', r), () => console.log(ms(), 'A на связи:', a.online())); await sleep(6000);
console.log(ms(), 'публикую', a.pub('p1', '{"n":"Ёлка","d":5}')); await sleep(1500);
const b = Net.join(room, (id, s, r) => console.log(ms(), 'B получил', id, s, 'retain', r), () => console.log(ms(), 'B на связи:', b.online())); await sleep(5000);
a.pub('p1', ''); await sleep(700); process.exit();
