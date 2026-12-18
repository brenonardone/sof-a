import json,sys,re,io,os,unicodedata,collections
sys.path.insert(0,'.')
import chess,chess.pgn
from find import find,idx,n
from sel import S,SEARCH
SRC=os.environ.get('PGNMENTOR', 'PgnMentor').rstrip('/') + '/'
FAST=re.compile(r'blitz|rapid|bullet|armageddon|online|titled|g/|blind|simul|exh|tb |playoff|tiebreak|sudden|express|960|fischer random|amber|basque|lightning|quick|speed|klitschko|casual|odds|corr|airthings|chessable|charity|ftx|carlsen inv|prelim|\btb\b|lindores|san fermin|masters final|meltwater|champions tour|tour final|goldmoney|magnus|opera euro|oslo esports|skilling|new in chess|julius baer|crypto|banter|chess24|pro chess|bundesliga|rcc|showdown|chessbrah|nic classic|\binv\b|swiss|steinitz mem|clutch|speed|levitov|london classic',re.I)
def read(g):
    with open(SRC+g[0],'rb') as f:
        f.seek(g[1]); txt=f.read(20000).decode('latin-1')
    game=chess.pgn.read_game(io.StringIO(txt))
    b=game.board(); sans=[]
    for mv in game.mainline_moves():
        sans.append(b.san(mv)); b.push(mv)
    return game.headers,sans
def pick(w,b,y,ev=None,rnd=None,res=None,classical=True):
    r=find(w,b,y)
    r=[g for g in r if g[7]!='1/2-1/2' and (ev is None or n(ev) in n(g[5])) and (rnd is None or g[8]==rnd or g[8].split('.')[0]==rnd) and (res is None or g[7]==res)]
    if classical:
        r2=[g for g in r if not FAST.search(g[5])]
        r=r2 or r
    return r[0] if r else None
out={};miss=[]
def add(id,g,theme,level,src):
    if g is None: miss.append(id);return
    try: hd,sans=read(g)
    except Exception as e: miss.append(id+' ERR '+str(e)); return
    if len(sans)<16: miss.append(id+' short');return
    key=(n(g[2]),n(g[3]),g[4],len(sans))
    if any(o['_key']==list(key) for o in out.values()): return
    out[id]=dict(_key=list(key),white=hd.get('White'),black=hd.get('Black'),date=hd.get('Date'),event=hd.get('Event'),site=hd.get('Site'),round=hd.get('Round'),result=hd.get('Result'),eco=hd.get('ECO',''),whiteElo=hd.get('WhiteElo',''),blackElo=hd.get('BlackElo',''),sans=sans,theme=theme,level=level,src=src,file=g[0])
for s in S:
    id,w,b,y,ev,rnd,res,th,lv=s
    add(id,pick(w,b,y,ev,rnd,res,classical=False),th,lv,'famosa')
for s in SEARCH:
    id,w,b,y,th,lv=s
    m=re.search(r'-(\d+)$',id); rnd=m.group(1) if m and int(m.group(1))<100 else None
    add(id,pick(w,b,y,None,rnd),th,lv,'famosa')
json.dump(dict(games=out,miss=miss),open('raw1.json','w'),ensure_ascii=False)
print(len(out),'ok; miss:',miss)
# ——— Grupos automáticos ———
def decisive(rows,winner=None):
    o=[]
    for g in rows:
        if g[7]=='1/2-1/2' or FAST.search(g[5]): continue
        if winner and not ((n(winner) in n(g[2]) and g[7]=='1-0') or (n(winner) in n(g[3]) and g[7]=='0-1')): continue
        o.append(g)
    return o
def slug(s): return re.sub(r'[^a-z0-9]+','-',n(s.split(',')[0])).strip('-')
def gid(g): 
    r=g[8].split('.')[0]
    return f"{slug(g[2])}-{slug(g[3])}-{g[4]}"+(f"-{r}" if r.isdigit() else '')
# Matches pelo título: as 2 vitórias de 30 a 60 lances mais tardias (decidem o match), por match
wch=collections.defaultdict(list)
for g in idx:
    if re.match(r'World Championship \d+|PCA-World Championship$|FIDE-Wch$|Braingames WCC|^WCh( 20\d\d)?$|^WCh-FIDE$',g[5]) and g[7]!='1/2-1/2':
        wch[(g[4],g[5])].append(g)
for k in sorted(wch):
    rows=sorted({(g[2],g[3],g[8]):g for g in wch[k]}.values(),key=lambda g:float(g[8]) if re.match(r'^\d+(\.\d+)?$',g[8]) else 0)
    picked=0
    for g in reversed(rows):
        if picked>=1: break
        id=gid(g)
        if id in out: continue
        try: hd,sans=read(g)
        except Exception: continue
        if not 50<=len(sans)<=120: continue
        add(id,g,'mundial','avancado','mundial');picked+=1
# Mulheres, brasileiros e jovens: vitórias clássicas contra os adversários de rating mais alto
def elo(g,side): 
    try: return int(g[10] if side=='b' else g[9])
    except: return 0
POOL=[('Menchik',2,'mulheres'),('Gaprindashvili',2,'mulheres'),('Chiburdanidze',2,'mulheres'),('Hou Yifan',3,'mulheres'),('Ju Wenjun',2,'mulheres'),('Polgar, Judit',2,'mulheres'),('Polgar, Susan',1,'mulheres'),('Kosteniuk',1,'mulheres'),
 ('Mecking',4,'brasileiros'),('Vescovi',2,'brasileiros'),('Leitao',2,'brasileiros'),('Fier,',2,'brasileiros'),('Mekhitarian',2,'brasileiros'),('Supi',1,'brasileiros'),
 ('Gukesh',2,'jovens'),('Praggnanandhaa',2,'jovens'),('Erigaisi',1,'jovens'),('Abdusattorov',2,'jovens'),('Ding Liren',2,'jovens'),('Firouzja',1,'jovens'),('Nakamura',1,'jovens')]
for name,k,grp in POOL:
    rows=[g for g in idx if n(name) in n(g[2]) or n(name) in n(g[3])]
    rows=decisive(rows,name)
    rows.sort(key=lambda g:-(elo(g,'b') if n(name) in n(g[2]) else elo(g,'w')))
    picked=0
    for g in rows:
        if picked>=k: break
        id=gid(g)
        if id in out: continue
        try: hd,sans=read(g)
        except Exception: continue
        if not 40<=len(sans)<=110: continue
        add(id,g,grp,'avancado',grp); picked+=1
json.dump(dict(games=out,miss=miss),open('raw1.json','w'),ensure_ascii=False)
import collections as C
print(len(out),C.Counter(v['src'] for v in out.values()),'miss',miss)
