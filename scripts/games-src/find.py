import json,sys,unicodedata
idx=json.load(open('idx.json'))
def n(s): return unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()
def find(w,b,y=None):
    r=[g for g in idx if n(w) in n(g[2]) and n(b) in n(g[3]) and (y is None or g[4]==str(y))]
    seen=set();o=[]
    for g in r:
        k=(n(g[2]),n(g[3]),g[4],g[5],g[8])
        if k in seen: continue
        seen.add(k);o.append(g)
    return o
if __name__=='__main__':
    for q in sys.argv[1:]:
        p=q.split('|'); y=p[2] if len(p)>2 and p[2] else None
        r=find(p[0],p[1],y)
        print('##',q,len(r))
        for g in r[:6]: print('  ',g)
