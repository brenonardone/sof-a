import os,re,json,sys
src=sys.argv[1]; out=[]
hdr=re.compile(r'^\[(\w+) "(.*)"\]')
for fn in sorted(os.listdir(src)):
    if not fn.endswith('.pgn'): continue
    with open(os.path.join(src,fn),'rb') as f:
        h={};pos=0;start=None
        for raw in f:
            line=raw.decode('latin-1').strip()
            m=hdr.match(line)
            if m:
                if not h: start=pos
                h[m.group(1)]=m.group(2)
            elif h and line=='' :
                pass
            elif h:
                out.append((fn,start,h.get('White',''),h.get('Black',''),h.get('Date','')[:4],h.get('Event',''),h.get('Site',''),h.get('Result',''),h.get('Round',''),h.get('WhiteElo',''),h.get('BlackElo',''),h.get('ECO','')));h={}
            pos+=len(raw)
json.dump(out,open('idx.json','w'))
print(len(out))
