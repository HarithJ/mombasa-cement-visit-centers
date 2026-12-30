# County topsoil (0-15 cm): mean of every SoilGrids cell inside the county; 0-5 cm weighted 1, 5-15 cm weighted 2.
import json,sys
from PIL import Image,ImageDraw
D=sys.argv[1]; W,H=405,520; ext=(33.9,42.0,-4.8,5.6)
im={(p,d):Image.open(f'{D}/soil/{p}_{d}.tif').load() for p in('phh2o','soc','clay','sand') for d in('0-5cm','5-15cm')}
def tex(s,c):
    z=100-s-c
    if c>=40: return 'clay' if s<45 and z<40 else ('sandy clay' if s>=45 else 'silty clay')
    if c>=35 and s>45: return 'sandy clay'
    if c>=27: return 'sandy clay loam' if s>45 else ('clay loam' if s>20 else 'silty clay loam')
    if c>=20 and s>45: return 'sandy clay loam'
    if s>=85: return 'sand'
    if s>=70: return 'loamy sand' if c<15 and z+2*c<30 else 'sandy loam'
    if s>=52: return 'sandy loam'
    return 'loam' if z<50 else 'silt loam'
out={}
for f in json.load(open(D+'/counties.geojson',encoding='utf-8'))['features']:
    G=f['geometry']; m=Image.new('L',(W,H)); dr=ImageDraw.Draw(m)
    for poly in (G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']]):
        for k,r in enumerate(poly): dr.polygon([((x-ext[0])/(ext[1]-ext[0])*W,(ext[3]-y)/(ext[3]-ext[2])*H) for x,y,*_ in r],fill=0 if k else 1)
    px=m.load(); cells=[(x,y) for x in range(W) for y in range(H) if px[x,y]]; o={}
    for p in('phh2o','soc','clay','sand'):
        v=[(im[p,'0-5cm'][c]+2*im[p,'5-15cm'][c])/30 for c in cells if im[p,'0-5cm'][c]>0 and im[p,'5-15cm'][c]>0]
        v.sort(); o[p]=round(sum(v)/len(v),1); 
        if p=='phh2o': o['phlo'],o['phhi']=round(v[len(v)//10],1),round(v[-1-len(v)//10],1)
    o['cells']=len(v); o['texture']=tex(o['sand'],o['clay']); o['om']=round(o['soc']/10*1.724,1); out[f['properties']['shapeName']]=o
json.dump(out,open(D+'/soil.json','w'))
for n,o in sorted(out.items()): print(n,o['cells'],'pH',o['phh2o'],o['phlo'],o['phhi'],'SOC g/kg',o['soc'],'OM%',o['om'],'clay',o['clay'],'sand',o['sand'],o['texture'])
