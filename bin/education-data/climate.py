# County climate: average of up to five spread-out points inside each county (NASA POWER 2001-2025).
import json,sys,urllib.request,time,concurrent.futures as cf
D=sys.argv[1]; P=json.load(open(D+'/climate.json'))['points']
def get(a):
    n,(x,y)=a
    u=f'https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=T2M,PRECTOTCORR&community=AG&longitude={x:.3f}&latitude={y:.3f}&format=JSON'
    for k in range(3):
        try:
            with urllib.request.urlopen(u,timeout=25) as r: return n,json.load(r)['properties']['parameter']
        except Exception: time.sleep(2+2*k)
    return n,None
with cf.ThreadPoolExecutor(5) as ex: res=list(ex.map(get,[(n,p) for n in P for p in P[n]]))
M='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(); dm=[31,28.25,31,30,31,30,31,31,30,31,30,31]; out={}
for n in P:
    r=[v for m,v in res if m==n and v]
    out[n]={'n':len(r),'t':[round(sum(v['T2M'][m] for v in r)/len(r),1) for m in M],'r':[round(sum(v['PRECTOTCORR'][m] for v in r)/len(r)*d) for m,d in zip(M,dm)]}
json.dump(out,open(D+'/climate-mean.json','w'))
for n,v in out.items(): print(n,v['n'],round(sum(v['t'])/12,1),sum(v['r']))
