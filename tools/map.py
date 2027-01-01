# python tools/map.py <countries-50m.json>: карта для map/ (world-atlas 2.0.2, Natural Earth, общественное достояние) -> map/map.json
import json, math, re, sys
from pathlib import Path
from collections import defaultdict
from shapely.geometry import Polygon, LineString, Point, box
from shapely.ops import unary_union
from shapely.affinity import translate
root = Path(__file__).parent.parent; topo = json.load(open(sys.argv[1], encoding='utf8'))
sx, sy = topo['transform']['scale']; tx, ty = topo['transform']['translate']; arcs = []
for a in topo['arcs']:
    x = y = 0; o = []
    for dx, dy in a: x += dx; y += dy; o.append((x * sx + tx, y * sy + ty))
    arcs.append(o)
def thin(a): # общая граница упрощается один раз на обе страны, иначе между ними щели
    if a[0] != a[-1]: return list(LineString(a).simplify(.025).coords)
    m = len(a) // 2; return list(LineString(a[:m + 1]).simplify(.025).coords)[:-1] + list(LineString(a[m:]).simplify(.025).coords)
slim = [thin(a) if len(a) > 4 else a for a in arcs]
def ring(r, arcs=arcs):
    o = []
    for i in r: a = arcs[i] if i >= 0 else arcs[~i][::-1]; o += a[1:] if o else a
    return o
def split(rs): # многоугольник через 180-й меридиан режем надвое
    r = rs[0]
    if all(abs(a[0] - b[0]) < 180 for a, b in zip(r, r[1:])): return [Polygon(r, rs[1:]).buffer(0)]
    g = Polygon([(x + 360 if x < 0 else x, y) for x, y in r]).buffer(0)
    return [g.intersection(box(0, -90, 180, 90)), translate(g.intersection(box(180, -90, 360, 90)), -360)]
geo = {}
for g in topo['objects']['countries']['geometries']:
    if 'arcs' not in g: continue
    ps = [g['arcs']] if g['type'] == 'Polygon' else g['arcs']
    geo[g['properties']['name']] = unary_union([x for p in ps for x in split([ring(r) for r in p])])
co = {}
for s in (root / 'tools/coords.txt').read_text('utf8').strip().split(';'): m = re.match(r'(.+) (-?[\d.]+) (-?[\d.]+)$', s.strip()); co[m[1]] = (float(m[3]), float(m[2]))
D = json.load(open(root / 'results/data.json', encoding='utf8'))
# где 2027 ещё не наступил: UTC-10, UTC-11, Маркизы (-9:30). Нужна только чтобы отобрать уцелевшие острова
ALIVE = [(-180,53),(-169.5,53.5),(-169.5,50.5),(-142.5,50.5),(-142.5,-5),(-135.5,-7),(-135.5,-21.5),(-142.5,-25),(-142.5,-57),(-172.5,-57),(-172.5,-15.5),(-171.05,-14.4),(-171.05,-12),(-169,-7.6),(-156.5,-7.6),(-154,-12),(-149.5,-12),(-149.5,-5),(-152,0),(-155,5.5),(-162,6.5),(-180,5)]
alive = Polygon(ALIVE); assert alive.is_valid
# проверки: город стоит в своей стране, а выжившие и только они в живой зоне
byc = defaultdict(set); far = []
assert len(co) == len(D['cities']) == 261 and {c['city'] for c in D['cities']} == set(co)
src = {l.split('|')[0]: l.split('|') for l in (root / 'cities.js').read_text('utf8').split('\n') if l.count('|') == 3}
for c in D['cities']:
    p = Point(co[c['city']]); n, d = min(((n, g.distance(p)) for n, g in geo.items()), key=lambda t: t[1]); byc[c['country']].add(n)
    if d > .15: far.append((c['city'], n, round(d, 2)))
    if alive.contains(p) != c['saved']: print('НЕ ТА ЗОНА', c['city'])
    l = float(src[c['city']][3]); 
    if abs(l - co[c['city']][0]) > 1.6: print('долгота отличается от игры:', c['city'], l, co[c['city']][0])
print('далеко от суши:', far); print({k: sorted(v) for k, v in byc.items()})
# Миллер, 2000 единиц в ширину
K = 2000 / (2 * math.pi); TOP, BOT = 79, -57; my = lambda la: 1.25 * math.log(math.tan(math.pi / 4 + .4 * math.radians(la))) * K
P = lambda p: (round((p[0] + 180) / 360 * 2000, 2), round(my(TOP) - my(max(-85, min(85, p[1]))), 2))
def path(rs): # целые сдвиги в 1/40 единицы: файл вдвое легче, а соседи всё равно совпадают
    o = []
    for r in rs:
        pts = []; [pts.append(x) for x in ((round(u * 40), round(v * 40)) for u, v in map(P, r)) if not pts or x != pts[-1]]
        if len(pts) > 3: o.append('M%d %dl' % pts[0] + ' '.join(f'{b[0] - a[0]} {b[1] - a[1]}' for a, b in zip(pts, pts[1:-1])).replace(' -', '-') + 'z')
    return ''.join(o)
paths, saved = [], []
for g in topo['objects']['countries']['geometries']:
    if 'arcs' not in g or g['properties']['name'] == 'Antarctica': continue
    d = ''
    for p in [g['arcs']] if g['type'] == 'Polygon' else g['arcs']:
        rs = [ring(r, slim) for r in p]
        if any(abs(a[0] - b[0]) > 180 for a, b in zip(rs[0], rs[0][1:])): rs = [list(q.exterior.coords) for x in split(rs) for q in getattr(x, 'geoms', [x]) if q.geom_type == 'Polygon' and not q.is_empty]
        if alive.contains(Polygon(ring(p[0])).representative_point()): saved.append(path(rs)); print('уцелел остров:', g['properties']['name'], [round(v, 1) for v in Polygon(ring(p[0])).centroid.coords[0]])
        else: d += path(rs)
    if d: paths.append(d)
out = {'w': 2000, 'h': round(my(TOP) - my(BOT)), 'land': paths, 'saved': ''.join(saved), 'cities': [[c['city'], c['country'], c['midnight'], int(c['saved']), *P(co[c['city']])] for c in D['cities']]}
(root / 'map/map.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), 'utf8'); print('размер', (root / 'map/map.json').stat().st_size, 'высота', out['h'])
