"""Uso: PGNMENTOR=... python3 extract2.py <repo>/data/games/index.json  (depois de extract.py)
Fase 4: completa cada mestre com vitórias em ritmo clássico até ter 3 partidas na coleção."""
import json,sys,re,collections
sys.path.insert(0,'.')
from find import idx,n
import extract as E   # reaproveita read/FAST/gid/add (roda a extração original; out já preenchido)
cur=collections.Counter(s for g in json.load(open(sys.argv[1])) for s in g['masters'])
KEYS={'mekhitarian':['mekhitarian'],'philidor':['philidor'],'susan-polgar':['polgar, zsuzsa','polgar,zsu','polgar,s'],'xie-jun':['xie jun'],
 'erigaisi':['erigaisi'],'firouzja':['firouzja'],'geller':['geller, efim','geller,e','geller, e'],'ivanchuk':['ivanchuk'],'keres':['keres'],
 'kosteniuk':['kosteniuk'],'la-bourdonnais':['bourdonnais'],'nakamura':['nakamura'],'nezhmetdinov':['nezhmetdinov'],'staunton':['staunton'],
 'stein':['stein, leonid','stein,l','stein, l'],'abdusattorov':['abdusattorov'],'alexandr-fier':['fier,a','fier, a'],'chiburdanidze':['chiburdanidze'],
 'ding-liren':['ding liren','ding,l'],'gaprindashvili':['gaprindashvili, nona','gaprindashvili,n','gaprindashvili, n'],'gukesh':['gukesh'],'ju-wenjun':['ju wenjun'],
 'larsen':['larsen, bent','larsen,b','larsen, b'],'pillsbury':['pillsbury'],'praggnanandhaa':['praggnanandhaa'],'rafael-leitao':['leitao,r','leitao, r','leitao, rafael'],
 'reti':['reti, richard','reti,r','reti, r'],'rubinstein':['rubinstein, akiba','rubinstein,a','rubinstein, a'],'vera-menchik':['menchik, vera','menchik,v','menchik, v'],
 'vescovi':['vescovi'],'zukertort':['zukertort'],'supi':['supi,l']}
GRP={'mekhitarian':'brasileiros','alexandr-fier':'brasileiros','rafael-leitao':'brasileiros','vescovi':'brasileiros','supi':'brasileiros',
 'susan-polgar':'mulheres','xie-jun':'mulheres','kosteniuk':'mulheres','chiburdanidze':'mulheres','gaprindashvili':'mulheres','ju-wenjun':'mulheres','vera-menchik':'mulheres',
 'erigaisi':'jovens','firouzja':'jovens','abdusattorov':'jovens','gukesh':'jovens','praggnanandhaa':'jovens','ding-liren':'jovens','nakamura':'jovens'}
freq=collections.Counter()
for g in idx: freq[n(g[2])]+=1; freq[n(g[3])]+=1
def elo(x):
    try: return int(x)
    except: return 0
def strength(g,white):   # força do adversário: rating; sem rating, quantas partidas ele tem na base
    e=elo(g[10] if white else g[9]); o=n(g[3] if white else g[2])
    return (e, freq[o])
added=collections.Counter()
for slug,keys in KEYS.items():
    need=3-cur[slug]
    if need<=0: continue
    rows=[]
    for g in idx:
        w=any(k in n(g[2]) for k in keys); b=any(k in n(g[3]) for k in keys)
        if not (w or b) or E.FAST.search(g[5]) or g[1] is None: continue
        if (w and g[7]=='1-0') or (b and g[7]=='0-1'): rows.append((strength(g,w),g))
    rows.sort(key=lambda r:r[0],reverse=True)
    lo=20 if slug in ('philidor','la-bourdonnais','staunton') else 40
    for _,g in rows:
        if added[slug]>=need: break
        id=E.gid(g)
        if id in E.out: continue
        try: hd,sans=E.read(g)
        except Exception: continue
        if not lo<=len(sans)<=110: continue
        if any(o['sans']==sans for o in E.out.values()): continue   # mesma partida com outro nome
        before=len(E.out); E.add(id,g,GRP.get(slug,'mestres'),'avancado',GRP.get(slug,'mestres'))
        if len(E.out)>before: added[slug]+=1
    print(slug,'tinha',cur[slug],'+',added[slug],flush=True)
# Mekhitarian: as vitórias clássicas da base são longas (mais de 110 lances), por isso entram à mão.
for g in idx:
    if g[0] in ('Mecking.pgn','WorldCup2021.pgn') and g[2]=='Mekhitarian,K' and g[8] in ('3.2','1.1'):
        E.add(E.gid(g)+('-1' if g[8]=='1.1' else ''),g,'brasileiros','avancado','brasileiros')
json.dump(dict(games=E.out,miss=E.miss),open('raw1.json','w'),ensure_ascii=False)
print(len(E.out),'partidas')
