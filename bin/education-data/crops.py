# KNBS National Agriculture Production Report 2025, annexes 1-10: 2024 (provisional) and 2023 area and production by county.
import json,re,sys,warnings; warnings.filterwarnings('ignore')
import pymupdf
D=sys.argv[1]; d=pymupdf.open(D+'/knbs.pdf')
C=[f['properties']['shapeName'] for f in json.load(open(D+'/counties.geojson',encoding='utf-8'))['features']]
key=lambda s: re.sub('[^a-z]','',s.lower())
K={key(c):c for c in C}; K['tharakanithi']='Tharaka'; K['nairobicity']='Nairobi'; K['murang']="Murang'a"
crops={'maize':(185,186),'millet':(187,),'sorghum':(188,189),'beans':(190,191),'cowpeas':(192,),'greengrams':(193,),'pigeonpeas':(194,),'potatoes':(195,),'sweetpotatoes':(196,197),'cassava':(198,199)}
num=lambda s: re.fullmatch(r'[\d,\.]+|-|–',s)
out={}
for c,pages in crops.items():
    rows={}; tot=None; odd=[]; raw=[]
    for pn in pages:
        # words run bottom-to-top: each table row is one x position
        W=d[pn].get_text('words'); lines=[]
        for w in sorted(W,key=lambda w:(w[0]+w[2])/2):
            x=(w[0]+w[2])/2
            if lines and x-lines[-1][0]<4: lines[-1][1].append(w)
            else: lines.append([x,[w]])
        for x,ws in lines:
            ws=sorted(ws,key=lambda w:-w[1]); n=key(''.join(w[4] for w in ws if not num(w[4])))
            v=[((w[1]+w[3])/2,0 if w[4] in '-–' else float(w[4].replace(',',''))) for w in ws if num(w[4])]
            v=[q for q in v if not(q[1]==2025 and q[0]<300 and len(v)%2)]
            name=next((K[k] for k in sorted(K,key=len,reverse=True) if n.startswith(k)),None)
            if name: raw.append((pn,name,v))
            elif n.startswith('total') or 'kenya' in n: tot=[q[1] for q in v]
            elif len(v)>5: odd.append((n,v))
    # short rows: put each number under its own column, using the column places of the full rows on that page
    for pn,name,v in raw:
        if len(v)==10: rows[name]=[q[1] for q in v]
        else:
            full=[r for q,_,r in raw if q==pn and len(r)==10]; cols=[sum(r[i][0] for r in full)/len(full) for i in range(10)]
            r=[None]*10
            for y,val in v: r[min(range(10),key=lambda i:abs(cols[i]-y))]=val
            rows[name]=r; print('   short',name,r)
    out[c]=rows; bad={k:v for k,v in rows.items() if len(v)!=10}
    s=[sum(v[i] or 0 for v in rows.values()) for i in (7,9)]
    print(c,len(rows),'sum23/24',s,'total',tot and [tot[i] for i in (7,9) if i<len(tot)],'BAD',bad,'ODD',odd[:3])
json.dump(out,open(D+'/crops.json','w'))
for n in('Uasin Gishu','Trans Nzoia','Narok','Kakamega','Bungoma','Wajir','Garissa'): print(n,out['maize'].get(n))
