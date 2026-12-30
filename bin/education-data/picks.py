"""Chooses which crops each county page suggests, so no crop is offered twice.

  python picks.py ../../public/assets/education-data.json

A crop's score is its weather and soil match, or its real five-year harvest against Kenya's average if that says more:
county averages hide the hills and river banks where people really farm.
  best   suits the county            irr    needs water, then does well
  alt    suits it, but few grow it   risky  widely planted, yet poor on both counts
  proven weak match on paper, but farmers already harvest it well
"""
import json, sys

FACTORY = ('coffee', 'tea')          # sold through factories and grown only in known areas, so never a general suggestion

def five(g):
    a = p = 0
    for i in range(0, 10, 2):
        if g[i] and g[i + 1] is not None: a += g[i]; p += g[i + 1]
    return p / a if a else 0

def clean(counties):
    """Drops harvests that cannot be true, e.g. 2,914 t of beans from 299 ha."""
    dropped = []
    for k in {k for c in counties.values() for k in c['grown']}:
        a = sum(c['grown'][k][8] or 0 for c in counties.values() if k in c['grown']); p = sum(c['grown'][k][9] or 0 for c in counties.values() if k in c['grown'])
        for n, c in counties.items():
            g = c['grown'].get(k)
            for i in range(0, 10, 2) if g else []:
                if g[i] and g[i + 1] and g[i + 1] / g[i] > 5 * p / a: dropped.append((n, k, 2020 + i // 2, g[i], g[i + 1])); g[i] = g[i + 1] = None
    return dropped

def choose(counties):
    tot = {}
    for c in counties.values():
        for k, g in c['grown'].items():
            t = tot.setdefault(k, [0, 0])
            for i in range(0, 10, 2):
                if g[i] and g[i + 1] is not None: t[0] += g[i]; t[1] += g[i + 1]
    for c in counties.values():
        fit, top = c['fit'], c['top']
        real = {k: five(c['grown'][k]) / (tot[k][1] / tot[k][0]) for k in top if (c['grown'][k][8] or 0) >= 50}
        score = {k: max(v[0], min(100, round(65 * real.get(k, 0))) if v[1] or real.get(k, 0) >= .8 else 0) for k, v in fit.items()}   # a crop the climate rules out needs a strong harvest to count
        rank = sorted((k for k in fit if k not in FACTORY or k in c['also']), key=lambda k: (-score[k], k not in top, -fit[k][1]))
        best = [k for k in rank if score[k] >= 55][:5]
        best += [k for k in rank if 40 <= score[k] < 55][:max(0, 4 - len(best))]
        irr = [k for k in sorted(fit, key=lambda k: -fit[k][1]) if score[k] < 40 and fit[k][1] >= 60 and k not in FACTORY][:5]
        alt = [k for k in rank if score[k] >= 40 and k not in best and k not in top[:4] and k not in c['also']][:5]
        c.update(best=best, irr=irr, alt=alt, risky=[k for k in top[:2] if score[k] < 40], proven=[k for k in top if fit[k][0] < 40 <= score[k]], score={k: score[k] for k in top})

if __name__ == '__main__':
    d = json.load(open(sys.argv[1], encoding='utf-8'))
    for x in clean(d['counties']): print('dropped', *x)
    choose(d['counties'])
    json.dump(d, open(sys.argv[1], 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':'))
    for n, c in d['counties'].items():
        assert not set(c['best']) & set(c['alt']) and not set(c['best']) & set(c['irr']) and not set(c['alt']) & set(c['irr']), n
        print(f"{n}: BEST {','.join(c['best'])} | ALT {','.join(c['alt'])} | IRR {','.join(c['irr'])} | RISKY {','.join(c['risky'])} | PROVEN {','.join(c['proven'])}")
