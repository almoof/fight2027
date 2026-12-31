'use strict';
// Общая комната без сервера: крошечный MQTT-клиент поверх WebSocket. Два публичных брокера дублируют друг друга.
// Последнее состояние каждого игрока хранится на брокере (retain), поэтому топ видят все, кто зайдёт позже.
globalThis.Net = (() => {
  const URLS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], enc = new TextEncoder(), dec = new TextDecoder();
  const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const packet = (head, body) => { const o = [head]; let n = body.length; do { let d = n % 128; n = n >> 7; o.push(n ? d | 128 : d); } while (n); return new Uint8Array([...o, ...body]); };
  function link(url, prefix, onMsg, onState) {
    let ws, buf = new Uint8Array(0), ping, wait = 1500, up = false, closed = false;
    const send = p => { if (ws && ws.readyState === 1) { ws.send(p); return true; } return false; };
    const open = () => {
      if (closed) return; try { ws = new WebSocket(url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer'; buf = new Uint8Array(0);
      const guard = setTimeout(() => { if (!up) ws.close(); }, 9000);
      ws.onopen = () => send(packet(0x10, [...str('MQTT'), 4, 2, 0, 50, ...str('c' + Math.random().toString(36).slice(2, 14))]));
      ws.onmessage = e => {
        const a = new Uint8Array(e.data), j = new Uint8Array(buf.length + a.length); j.set(buf); j.set(a, buf.length); buf = j;
        for (;;) {
          let n = 0, m = 1, i = 1, b; do { if (i >= buf.length || i > 4) return; b = buf[i++]; n += (b & 127) * m; m *= 128; } while (b & 128);
          if (buf.length < i + n) return; const head = buf[0], body = buf.subarray(i, i + n); buf = buf.slice(i + n);
          if (head >> 4 === 2) { if (body[1] !== 0) return ws.close(); up = true; wait = 1500; send(packet(0x82, [0, 1, ...str(prefix + '+'), 0])); clearInterval(ping); ping = setInterval(() => send(new Uint8Array([0xC0, 0])), 30000); onState(); }
          else if (head >> 4 === 3) { const l = body[0] << 8 | body[1], q = head >> 1 & 3; if (body.length < 1200) onMsg(dec.decode(body.subarray(2, 2 + l)).slice(prefix.length), dec.decode(body.subarray(2 + l + (q ? 2 : 0))), !!(head & 1)); }
        }
      };
      ws.onclose = () => { clearTimeout(guard); clearInterval(ping); const was = up; up = false; if (was) onState(); setTimeout(open, wait * (1 + Math.random())); wait = Math.min(wait * 2, 30000); };
    };
    open();
    return { up: () => up, pub: (id, s) => up && send(packet(0x31, [...str(prefix + id), ...enc.encode(s)])), close: () => { closed = true; ws.close(); } };
  }
  return { join(prefix, onMsg, onState) { const l = URLS.map(u => link(u, prefix, onMsg, onState)); return { online: () => l.filter(x => x.up()).length, pub: (id, s) => l.map(x => x.pub(id, s)), close: () => l.forEach(x => x.close()) }; } };
})();
