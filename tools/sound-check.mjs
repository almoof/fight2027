// node tools/sound-check.mjs: пик, громкость и «центр тяжести» спектра каждого звука
import fs from 'node:fs'; import vm from 'node:vm';
vm.runInThisContext(fs.readFileSync(new URL('../synth.js', import.meta.url), 'utf8'));
for (const [n, f] of Object.entries(globalThis.BANK)) {
  const t0 = performance.now(), v = f().flat(), ms = performance.now() - t0, a = v[0]; let pk = 0, e = 0, d = 0, bad = 0;
  for (let i = 1; i < a.length; i++) { if (!Number.isFinite(a[i])) bad++; pk = Math.max(pk, Math.abs(a[i])); e += a[i] ** 2; d += (a[i] - a[i - 1]) ** 2; }
  const hz = Math.sqrt(d / e) * 32000 / (2 * Math.PI);
  console.log(n.padEnd(8), 'сек', (a.length / 32000).toFixed(2), 'пик', pk.toFixed(2), 'rms', (10 * Math.log10(e / a.length)).toFixed(1), 'дБ, частота ~', hz.toFixed(0), 'мс', ms.toFixed(0), bad ? 'БРАК ' + bad : '');
}
