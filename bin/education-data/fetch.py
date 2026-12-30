# One reading per county: climate (NASA POWER) and topsoil (ISRIC SoilGrids) at an interior point of the county.
import json,sys,time,urllib.request,concurrent.futures as cf
D=sys.argv[1]
def inside(p,ring):
    x,y=p; r=False
    for i in range(len(ring)):
        x1,y1=ring[i][:2]; x2,y2=ring[i-1][:2]
        if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: r=not r
    return r
def area(r): return abs(sum(r[i-1][0]*r[i][1]-r[i][0]*r[i-1][1] for i in range(len(r))))/2
def interior(ring):
    a=sum(r0[0]*r1[1]-r1[0]*r0[1] for r0,r1 in zip(ring,ring[1:]+ring[:1]))/2
    cx=sum((p[0]+q[0])*(p[0]*q[1]-q[0]*p[1]) for p,q in zip(ring,ring[1:]+ring[:1]))/(6*a)
    cy=sum((p[1]+q[1])*(p[0]*q[1]-q[0]*p[1]) for p,q in zip(ring,ring[1:]+ring[:1]))/(6*a)
    xs=[p[0] for p in ring]; ys=[p[1] for p in ring]; n=24; c=[]
    for i in range(1,n):
        for j in range(1,n):
            p=(min(xs)+(max(xs)-min(xs))*i/n, min(ys)+(max(ys)-min(ys))*j/n)
            if inside(p,ring): c.append(((p[0]-cx)**2+(p[1]-cy)**2,p))
    pts=[p for _,p in sorted(c)]
    return ([(cx,cy)] if inside((cx,cy),ring) else [])+pts[:1]+pts[len(pts)//4:len(pts)//4+1]+pts[len(pts)//2:len(pts)//2+1]+pts[-1:]
def get(u,t=25):
    for k in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=t) as r: return json.load(r)
        except Exception as e: err=e; time.sleep(2+3*k)
    return {'error':str(err)}
g=json.load(open(D+'/counties.geojson',encoding='utf-8'))
pts={}
for f in g['features']:
    G=f['geometry']; rings=[p[0] for p in (G['coordinates'] if G['type']=='MultiPolygon' else [G['coordinates']])]
    pts[f['properties']['shapeName']]=interior(max(rings,key=area))
def clim(n):
    x,y=pts[n][0]; j=get(f'https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=T2M,PRECTOTCORR&community=AG&longitude={x:.3f}&latitude={y:.3f}&format=JSON')
    return n,{'point':[round(x,3),round(y,3)],'data':j.get('properties',{}).get('parameter'),'range':j.get('header',{}).get('range'),'error':j.get('error')}
with cf.ThreadPoolExecutor(5) as ex: out=dict(ex.map(clim,pts))
json.dump({'points':pts,'climate':out},open(D+'/climate.json','w'))
print(sum(1 for v in out.values() if v['data']),'climate', next(iter(out.values()))['range'])
print([n for n,v in out.items() if not v['data']])
