# Analisa só as partidas de raw1.json que ainda não estão em an.*.json (uso: python3 analyze_new.py i n).
import json,os,sys,chess,chess.engine
k,N=int(sys.argv[1]),int(sys.argv[2])
d=json.load(open('raw1.json'))['games']
import glob
done=set()
for f in glob.glob('an.*.json'): done|=set(json.load(open(f)))
ids=[i for i in sorted(d) if i not in done][k::N]
eng=chess.engine.SimpleEngine.popen_uci('/usr/games/stockfish')
eng.configure({'Threads':1,'Hash':64})
def sc(s,turn):
    s=s.pov(chess.WHITE)
    return s.score(mate_score=10000)
out=json.load(open(f'an.p4{k}.json')) if os.path.exists(f'an.p4{k}.json') else {}   # não apaga análises anteriores
for gi in ids:
    b=chess.Board(); plies=[]
    for san in d[gi]['sans']:
        info=eng.analyse(b,chess.engine.Limit(depth=13,time=0.6),multipv=3)
        top=[(b.san(i['pv'][0]),sc(i['score'],b.turn)) for i in info if 'pv' in i]
        mv=b.parse_san(san)
        plies.append(dict(top=top))
        b.push(mv)
    # avaliação após o último lance
    if not b.is_game_over():
        info=eng.analyse(b,chess.engine.Limit(depth=13,time=0.6))
        final=sc(info['score'],b.turn)
    else:
        final=10000 if b.is_checkmate() and not b.turn else (-10000 if b.is_checkmate() else 0)
    out[gi]=dict(plies=plies,final=final)
    print(gi,flush=True)
    json.dump(out,open(f'an.p4{k}.json','w'))
eng.quit()
