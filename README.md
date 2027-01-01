# Битва с 2027

Города мира в реальном времени отбиваются от 2027 года. У босса всегда 100% HP.

Сайт: https://almoof.github.io/fight2027/
С героями игроков и общим топом: https://almoof.github.io/fight2027/heroes/
Итоги битвы: https://almoof.github.io/fight2027/results/ (`tools/snapshot.mjs` снимает топ, `tools/results.mjs` считает сводку)
Карта битвы: https://almoof.github.io/fight2027/map/ (`tools/map.py` собирает её из world-atlas и `tools/coords.txt`)

- `?t=2026-12-31T20:59:50Z`: начать с указанного момента
- `?speed=1500`: ускорить время
- `node tools/check.mjs --flags`: проверить города и докачать флаги (flagcdn.com)
- `heroes/?room=имя`: отдельная тестовая комната, не трогает настоящий топ
- `node tools/sound-check.mjs`, `tools/net-check.mjs`, `tools/fps.mjs <url>`: проверки звука, сети и скорости
