import json,sys,urllib.request,time,concurrent.futures as cf
D=sys.argv[1]; P=json.load(open(D+'/climate.json'))['points']
def get(a):
    n,(x,y)=a
    for k in range(3):
        try:
            with urllib.request.urlopen(f'https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN,RH2M&community=RE&longitude={x:.3f}&latitude={y:.3f}&format=JSON',timeout=25) as r: j=json.load(r); return n,j['properties']['parameter'],j['parameters']
        except Exception: time.sleep(2+2*k)
    return n,None,None
with cf.ThreadPoolExecutor(5) as ex: res=list(ex.map(get,[(n,p) for n in P for p in P[n][:3]]))
out={}
for n in P:
    r=[v for m,v,_ in res if m==n and v]; s=[v['ALLSKY_SFC_SW_DWN'] for v in r]
    out[n]={'sun':round(sum(v['ANN'] for v in s)/len(s),2),'low':round(sum(min(x for k,x in v.items() if k!='ANN') for v in s)/len(s),2),'rh':round(sum(v['RH2M']['ANN'] for v in r)/len(r))}
json.dump(out,open(D+'/solar.json','w')); print(res[0][2]); print(len(out),out['Nakuru'],out['Turkana'],out['Mombasa'])
