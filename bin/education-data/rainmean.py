# County monthly rainfall 2016-2025: mean of every CHIRPS cell inside the county, plus the driest and wettest year.
import json,sys
from PIL import Image,ImageDraw
D=sys.argv[1]; cells={}
for f in json.load(open(D+'/counties.geojson',encoding='utf-8'))['features']:
    G=f['geometry']; m=Image.new('L',(200,207)); dr=ImageDraw.Draw(m)          # 33.0-43.0 E
    for poly in (G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']]):
        for k,r in enumerate(poly): dr.polygon([((x-33)/.05,(5.5-y)/.05) for x,y,*_ in r],fill=0 if k else 1)
    px=m.load(); cells[f['properties']['shapeName']]=[(x,y) for x in range(200) for y in range(207) if px[x,y]]
val={n:{} for n in cells}
for y in range(2016,2026):
    for mo in range(1,13):
        im=Image.open(f'{D}/rain/{y}-{mo:02d}.tif').crop((1060,0,1260,207)); a=im.load()   # column (33+20)/.05
        for n,c in cells.items():
            v=[a[p] for p in c if a[p]>=0]; val[n][y,mo]=sum(v)/len(v)
out={}
for n,v in val.items():
    yr=[sum(v[y,m] for m in range(1,13)) for y in range(2016,2026)]
    out[n]={'r':[round(sum(v[y,m] for y in range(2016,2026))/10) for m in range(1,13)],'lo':round(min(yr)),'hi':round(max(yr)),'loy':2016+yr.index(min(yr)),'hiy':2016+yr.index(max(yr))}
json.dump(out,open(D+'/rain-mean.json','w'))
print({n:(sum(o['r']),o['lo'],o['hi']) for n,o in sorted(out.items())})
