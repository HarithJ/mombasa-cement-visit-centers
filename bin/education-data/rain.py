# CHIRPS v3 (UC Santa Barbara): satellite rainfall corrected with rain gauges. Fetches only Kenya's rows of each month.
import sys,struct,urllib.request,os,time,concurrent.futures as cf
D=sys.argv[1]; U='https://data.chc.ucsb.edu/products/CHIRPS/v3.0/monthly/africa/tifs/chirps-v3.0.%d.%02d.tif'
R0,R1=690,897   # 5.50 N to 4.85 S
def rng(u,a):
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(u,headers={'Range':'bytes='+a}),timeout=30) as r: return r.read(),r.headers.get('Content-Range')
        except Exception as e: err=e; time.sleep(1+k)
    raise err
def one(a):
    y,m=a; p=f'{D}/rain/{y}-{m:02d}.tif'
    if os.path.exists(p): return 0
    u=U%(y,m); t,cr=rng(u,'-24000'); size=int(cr.split('/')[1]); base=size-len(t); h,_=rng(u,'0-7'); o=struct.unpack('<I',h[4:8])[0]-base
    tags={}
    for i in range(struct.unpack('<H',t[o:o+2])[0]):
        k,ty,c,v=struct.unpack('<HHII',t[o+2+i*12:o+14+i*12]); tags[k]=(ty,c,v)
    arr=lambda k: struct.unpack('<%d%s'%(tags[k][1],'IH'[tags[k][0]==3]),t[tags[k][2]-base:tags[k][2]-base+tags[k][1]*(2 if tags[k][0]==3 else 4)])
    of,ln=arr(273)[R0:R1],arr(279)[R0:R1]; blob,_=rng(u,f'{of[0]}-{of[-1]+ln[-1]-1}'); n=R1-R0
    ent=[(256,4,1,1500),(257,4,1,n),(258,3,1,32),(259,3,1,5),(262,3,1,1),(273,4,n,None),(277,3,1,1),(278,4,1,1),(279,4,n,None),(339,3,1,3)]
    pos=8+2+12*len(ent)+4; so=pos; sl=so+4*n; data=sl+4*n; b=b'II*\0'+struct.pack('<IH',8,len(ent))
    for k,ty,c,v in ent: b+=struct.pack('<HHII',k,ty,c,{273:so,279:sl}.get(k,v))
    b+=struct.pack('<I',0)+struct.pack(f'<{n}I',*[data+x-of[0] for x in of])+struct.pack(f'<{n}I',*ln)+blob
    open(p,'wb').write(b); return len(blob)
t0=time.time(); todo=[(y,m) for y in range(2016,2026) for m in range(1,13)]
with cf.ThreadPoolExecutor(6) as ex: s=sum(ex.map(one,todo))
print(round(s/1e6,1),'MB',round(time.time()-t0),'s',len(os.listdir(D+'/rain')))
