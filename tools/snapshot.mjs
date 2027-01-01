// node tools/snapshot.mjs <файл> [секунды]: сырой снимок общей комнаты с обоих брокеров, только чтение
import { writeFileSync } from 'node:fs';
const [file, sec] = [process.argv[2], +process.argv[3] || 15], raw = [];
await import('../heroes/net.js');
const net = Net.join('ny-b7e41c/', (id, s, r) => raw.push({ id, s, r, at: Date.now() }), () => {});
setTimeout(() => { writeFileSync(file, JSON.stringify({ taken: Date.now(), online: net.online(), raw }, null, 1)); console.log('брокеров', net.online(), 'сообщений', raw.length); process.exit(); }, sec * 1000);
