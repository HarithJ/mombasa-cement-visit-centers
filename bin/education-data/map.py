# Draws the 47 counties as one SVG: neighbours share exactly the same simplified border, so no gaps show.
import json, sys, math, collections
D = sys.argv[1]
S = 100; X0, Y1 = 33.85, 5.1
FIX = {'Tharaka': 'Tharaka-Nithi'}
slug = lambda n: ''.join(c if c.isalnum() else '-' for c in n.lower().replace("'", ''))
F = json.load(open(D + '/counties.geojson', encoding='utf-8'))['features']
rings = []; owner = collections.defaultdict(set)
for f in F:
    n = f['properties']['shapeName']; G = f['geometry']
    for poly in (G['coordinates'] if G['type'] == 'MultiPolygon' else [G['coordinates']]):
        for r in poly:
            r = [(round(p[0], 6), round(p[1], 6)) for p in r]
            if r[0] == r[-1]: r = r[:-1]
            rings.append((n, r))
            for p in r: owner[p].add(n)

def dp(pts, tol):
    if len(pts) < 3: return pts
    (x1, y1), (x2, y2) = pts[0], pts[-1]; L = math.hypot(x2 - x1, y2 - y1); best = 0; k = 0
    for i in range(1, len(pts) - 1):
        x, y = pts[i]
        d = abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / L if L else math.hypot(x - x1, y - y1)
        if d > best: best, k = d, i
    if best <= tol: return [pts[0], pts[-1]]
    return dp(pts[:k + 1], tol)[:-1] + dp(pts[k:], tol)
sys.setrecursionlimit(20000)

def simplify(n, r, tol=0.006):
    N = len(r); own = [frozenset(owner[p]) for p in r]
    br = [i for i in range(N) if len(own[i]) > 2 or own[i] != own[i - 1] or own[i] != own[(i + 1) % N]]
    if not br:
        a = min(range(N), key=lambda i: r[i]); b = max(range(N), key=lambda i: r[i]); br = sorted({a, b})
    if len(br) == 1: br = sorted({br[0], (br[0] + N // 2) % N})
    out = []
    for a, b in zip(br, br[1:] + [br[0] + N]):
        arc = [r[i % N] for i in range(a, b + 1)]
        rev = arc[0] > arc[-1]                     # same direction whichever county asks
        s = dp(arc[::-1] if rev else arc, tol); out += (s[::-1] if rev else s)[:-1]
    return out
proj = lambda p: ((p[0] - X0) * S, (Y1 - p[1]) * S)
area = lambda r: abs(sum(r[i - 1][0] * r[i][1] - r[i][0] * r[i - 1][1] for i in range(len(r)))) / 2

def inside(p, r):
    x, y = p; c = False
    for i in range(len(r)):
        (x1, y1), (x2, y2) = r[i], r[i - 1]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1: c = not c
    return c

def width(r, x, y):
    xs = sorted((b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(r, r[1:] + r[:1]) if (a[1] > y) != (b[1] > y))
    l = max([v for v in xs if v <= x], default=x); h = min([v for v in xs if v >= x], default=x)
    return l, h
C = collections.defaultdict(list); before = after = 0
for n, r in rings:
    s = [proj(p) for p in simplify(n, r)]; before += len(r); after += len(s)
    if len(s) > 2: C[n].append(s)
out = {}
for n, rs in C.items():
    rs.sort(key=area, reverse=True); main = rs[0]
    d = ''.join('M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in r) + 'Z' for r in rs if area(r) > .4 or r is main)
    ys = [p[1] for p in main]; name = FIX.get(n, n); best = None
    # the spot where the name fits largest: check the room at the top and bottom of the letters
    for k in range(1, 40):
        y = min(ys) + (max(ys) - min(ys)) * k / 40
        for x in [min(p[0] for p in main) + (max(p[0] for p in main) - min(p[0] for p in main)) * j / 24 for j in range(1, 24)]:
            if not inside((x, y), main): continue
            for words in ([name], name.replace('-', '- ').split(' ')):
                fs = 17
                while fs > 4:
                    ok = True
                    for i, w in enumerate(words):
                        yy = y + (i - (len(words) - 1) / 2) * fs * 1.05
                        for q in (yy - fs * .38, yy, yy + fs * .38):
                            if not inside((x, q), main): ok = False; break
                            l, h = width(main, x, q)
                            if min(x - l, h - x) * 2 < len(w) * fs * .56 + 2: ok = False; break
                        if not ok: break
                    if ok: break
                    fs -= .5
                cen = abs(k / 40 - .5) * .8
                if best is None or fs - cen > best[0]: best = (fs - cen, fs, x, y, words)
    xs = [p[0] for p in main]
    out[n] = {'id': slug(name), 'name': name, 'd': d, 'fs': best[1], 'x': round(best[2], 1), 'y': round(best[3], 1), 'w': best[4],
              'box': [round(v) for v in (min(xs), min(ys), max(xs), max(ys))]}
json.dump(out, open(D + '/map.json', 'w'))
print(before, '->', after, 'points', sum(len(v['d']) for v in out.values()), 'bytes', len(out))
print(sorted((v['fs'], v['name']) for v in out.values())[:26])
print([min(v['box'][i] for v in out.values()) if i < 2 else max(v['box'][i] for v in out.values()) for i in range(4)])
