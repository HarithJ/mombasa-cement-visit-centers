import re,sys,json,urllib.request
f=sys.argv[1]; s=open(f+'.html',encoding='utf-8',errors='ignore').read()
u=re.search(r'"data_request_url":"([^"]+)"',s).group(1).replace('\\/','/')
d=json.load(urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=25))
json.dump(d,open(f+'.json','w')); print('==',f,len(d))
for r in d: print(' | '.join(str(x)[:120] for k,x in r['value'].items() if k!='___id___'))
