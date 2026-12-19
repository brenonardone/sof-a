"""Gera data/games/<id>.json e data/games/index.json a partir de raw1.json (lances),
an.*.json (análise do Stockfish) e hand.py (textos escritos à mão)."""
import json, glob, os, re, sys, io, unicodedata, hashlib
import chess, chess.pgn
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hand import H

REPO = sys.argv[1]
OUT = os.path.join(REPO, 'data', 'games')
raw = json.load(open('raw1.json'))['games']
an = {}
for f in glob.glob('an.*.json'):
    an.update(json.load(open(f)))

def n(s): return unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()

# ——— nomes ———
FULL = {}
for g in raw.values():
    for nm in (g['white'], g['black']):
        if ', ' in nm:
            last, first = nm.split(', ', 1)
            if len(first.strip()) > 2:
                FULL.setdefault(n(last.strip()), f"{first.strip()} {last.strip()}")
SPECIAL = {'Comp Deep Blue': 'Deep Blue (computador)', 'Duke Karl Count Isouard': 'Duque de Brunswick e conde Isouard',
           'Polgar,Ju': 'Judit Polgar', 'Hou,Y': 'Hou Yifan', 'Ju,W': 'Ju Wenjun', 'Kasparov,G': 'Gary Kasparov',
           'Kramnik,V': 'Vladimir Kramnik', 'Anand,V': 'Viswanathan Anand', 'Carlsen,M': 'Magnus Carlsen',
           'Caruana,F': 'Fabiano Caruana', 'Topalov,V': 'Veselin Topalov', 'Aronian,L': 'Levon Aronian', 'Ernst,S': 'Sipke Ernst',
           'Karjakin,Sergey': 'Sergey Karjakin', 'Von Bardeleben, Curt': 'Curt von Bardeleben', 'De Labourdonnais, Louis': 'Louis-Charles de La Bourdonnais',
           'Saint Amant, Pierre': 'Pierre de Saint-Amant', 'Jussupow, Artur': 'Artur Yusupov', 'Kortschnoj, Viktor': 'Viktor Korchnoi',
           'Kortschnoj, Viktor Lvovich': 'Viktor Korchnoi', 'Tan Lian Ann': 'Tan Lian Ann'}
def display(nm):
    nm = nm.strip()
    if nm in SPECIAL: return SPECIAL[nm]
    if ',' in nm:
        last, first = [x.strip() for x in nm.split(',', 1)]
        if len(first) <= 2 or (len(first) <= 3 and first.isalpha() and first[0].isupper() and len(first.split()) == 1 and first.upper() == first):
            return FULL.get(n(last), f"{first[0]}. {last}")
        first = re.sub(r'\b([A-Z])\b(?!\.)', r'\1.', first)
        return f"{first} {last}"
    return nm

# ——— mestres do app ———
MASTERS = {}
for f in glob.glob(os.path.join(REPO, 'data', 'masters', '*.json')):
    m = json.load(open(f)); MASTERS[m['slug']] = m['name']
ALIAS = {'judit-polgar': ['judit polgar'], 'susan-polgar': ['susan polgar', 'zsuzsa polgar'], 'mequinho': ['mecking'],
         'hou-yifan': ['hou yifan'], 'ding-liren': ['ding liren'], 'gukesh': ['gukesh'], 'rafael-leitao': ['leitao'],
         'alexandr-fier': ['fier'], 'supi': ['supi'], 'mekhitarian': ['mekhitarian'], 'vera-menchik': ['menchik'],
         'gaprindashvili': ['gaprindashvili'], 'stein': ['stein, leonid', 'leonid stein', 'stein,l', 'stein, l'],
         'xie-jun': ['xie jun', 'xie, jun'], 'ju-wenjun': ['ju wenjun', 'ju, wenjun'], 'praggnanandhaa': ['praggnanandhaa'],
         'nimzowitsch': ['nimzowitsch', 'nimzovich', 'nimzowitch'], 'korchnoi': ['korchnoi', 'kortschnoj'],
         'la-bourdonnais': ['bourdonnais'], 'reti': ['reti, r', 'richard reti', 'reti,r'], 'euwe': ['euwe'],
         'tal': ['tal, m', 'mikhail tal', 'tal,m']}
def master_name(raw):
    for slug, name in MASTERS.items():
        keys = ALIAS.get(slug) or [n(re.sub(r'\(.*\)', '', name).split()[-1])]
        if any(k in n(raw) or k in n(display(raw)) for k in keys): return name
    return display(raw)
def masters_of(names):
    out = []
    for slug, name in MASTERS.items():
        keys = ALIAS.get(slug) or [n(re.sub(r'\(.*\)', '', name).split()[-1])]
        if any(any(k in n(x) for k in keys) for x in names): out.append(slug)
    return sorted(out)

# ——— aberturas do repertório ———
def pgn_sans(pgn):
    g = chess.pgn.read_game(io.StringIO(pgn)); b = g.board(); s = []
    for mv in g.mainline_moves(): s.append(b.san(mv)); b.push(mv)
    return s
FAM = []
for f in sorted(glob.glob(os.path.join(REPO, 'data', 'openings', '*.json'))):
    d = json.load(open(f))
    for ln in d['lines']:
        FAM.append((d['id'], d['name'], ln['name'], pgn_sans(ln['pgn'])))
ECO = []
for f in sorted(glob.glob(os.path.join(os.environ.get('ECO_TSV', 'eco'), '*.tsv'))):
    for row in open(f).read().splitlines()[1:]:
        eco, name, pgn = row.split('\t')[:3]
        ECO.append((eco, name, pgn_sans(pgn)))
def keyfen(b): return ' '.join(b.fen().split()[:2])
def positions(sans):
    b = chess.Board(); out = []
    for x in sans: b.push_san(x); out.append(keyfen(b))
    return out
FAMPOS = {}
for fid, fname, lname, sans in FAM:
    for k, p in enumerate(positions(sans)):
        if k >= 5 and (p not in FAMPOS or FAMPOS[p][3] < k): FAMPOS[p] = (fid, fname, lname, k)
ECOPOS = {}
for eco, name, sans in ECO:
    if sans: ECOPOS[positions(sans)[-1]] = (eco, name)
def opening_of(sans):
    pos = positions(sans)
    o = {}
    for k in range(len(pos) - 1, -1, -1):
        if pos[k] in ECOPOS: o = {'eco': ECOPOS[pos[k]][0], 'name': ECOPOS[pos[k]][1]}; break
    for k in range(min(len(pos), 40) - 1, -1, -1):
        if pos[k] in FAMPOS:
            fid, fname, lname, _ = FAMPOS[pos[k]]
            o.update(id=fid, family=fname, line=lname, depth=k + 1); break
    return o

# ——— avaliação ———
def fmt(cp):
    if cp >= 9000: return 'mate para as brancas'
    if cp <= -9000: return 'mate para as pretas'
    v = cp / 100
    return ('+' if v > 0 else '') + f"{v:.1f}".replace('.', ',')
def adv(cp, sg, side, short=False):
    v = cp * sg
    if v >= 9000: return 'mate forçado'
    if v <= -9000: return 'mate para o adversário'
    if v >= 30: return f"{'só ' if short else ''}vantagem de {v/100:.1f}".replace('.', ',') + ('' if short else f' para as {side}')
    if v > -30: return 'igualdade'
    return f"vantagem de {-v/100:.1f} ao adversário".replace('.', ',')
VAL = {chess.PAWN: 1, chess.KNIGHT: 3, chess.BISHOP: 3, chess.ROOK: 5, chess.QUEEN: 9, chess.KING: 0}
PN = {chess.PAWN: 'o peão', chess.KNIGHT: 'o cavalo', chess.BISHOP: 'o bispo', chess.ROOK: 'a torre', chess.QUEEN: 'a dama', chess.KING: 'o rei'}
def material(b, color):
    return sum(VAL[p.piece_type] for p in b.piece_map().values() if p.color == color)
def is_sac(b, mv):
    """O lance deixa material de graça (segundo uma contagem simples de captura na casa de chegada)."""
    piece = b.piece_at(mv.from_square); cap = b.piece_at(mv.to_square)
    gained = VAL[cap.piece_type] if cap else 0
    b2 = b.copy(); b2.push(mv)
    if b2.is_check() and not b2.attackers(not piece.color, mv.to_square): return False
    att = b2.attackers(not piece.color, mv.to_square)
    if not att: return False
    lowest = min(VAL[b2.piece_at(s).piece_type] or 100 for s in att)
    defended = bool(b2.attackers(piece.color, mv.to_square))
    lost = VAL[piece.type if False else piece.piece_type]
    if defended: return lost - gained >= 2 and lowest < lost
    return lost - gained >= 2
def features(b, mv):
    f = []
    piece = b.piece_at(mv.from_square)
    if is_sac(b, mv): f.append(f"sacrifício: {PN[piece.piece_type]} pode ser tomado(a), mas isso custa caro")
    b2 = b.copy(); b2.push(mv)
    if b2.is_checkmate(): return ['xeque-mate']
    if b2.is_check(): f.append('xeque, que tira a escolha do adversário')
    elif b.is_capture(mv): f.append(f"captura {PN[b.piece_at(mv.to_square).piece_type] if b.piece_at(mv.to_square) else 'o peão'}")
    if mv.promotion: f.append('promoção')
    # ataque duplo
    targets = [s for s in b2.attacks(mv.to_square) if b2.piece_at(s) and b2.piece_at(s).color != piece.color and VAL[b2.piece_at(s).piece_type] > VAL[piece.piece_type]]
    if len(targets) >= 2 or (b2.is_check() and targets): f.append('ataque duplo')
    return f

def sq(m): return chess.square_name(m.from_square) + chess.square_name(m.to_square)

def build(gid, g):
    sans = g['sans']; A = an[gid]; P = A['plies']
    E = [p['top'][0][1] for p in P] + [A['final']]
    res = g['result']; winner = chess.WHITE if res == '1-0' else chess.BLACK
    W, B = master_name(g['white']), master_name(g['black'])
    wname = W if winner == chess.WHITE else B
    h = H.get(gid, {})
    notes = {}
    for k, v in h.get('notes', {}).items():
        m = re.match(r'(\d+)\.(\.\.)?(\S+)$', k)
        ply = (int(m.group(1)) - 1) * 2 + (1 if m.group(2) else 0)
        if ply >= len(sans) or sans[ply] != m.group(3): sys.exit(f'{gid}: comentário em "{k}", mas o lance da partida é {sans[ply] if ply < len(sans) else "nenhum"}')
        notes[ply] = v
    b = chess.Board(); boards = []
    for s in sans: boards.append(b.copy()); b.push_san(s)
    auto = {}
    mistakes, strong = [], []
    for i, s in enumerate(sans):
        mover = boards[i].turn; sign = 1 if mover == chess.WHITE else -1
        before, after = E[i] * sign, E[i + 1] * sign
        top = P[i]['top']
        if mover != winner and before > -250 and before - after >= 150 and top[0][0] != s:
            mistakes.append((before - after, i))
        if mover == winner and top[0][0] == s and len(top) > 1 and abs(E[i]) < 600:
            gap = (top[0][1] - top[1][1]) * sign
            if gap >= 120: strong.append((gap, i))
    mistakes.sort(reverse=True); strong.sort(reverse=True)
    cap = 2 if notes else 3
    for _, i in mistakes[:cap]:
        bd = boards[i]; best = bd.parse_san(P[i]['top'][0][0]); pl = bd.parse_san(sans[i])
        fb = features(bd, best)
        txt = f"Erro: a avaliação do motor vai de {fmt(E[i])} para {fmt(E[i + 1])}. Melhor era {P[i]['top'][0][0]}" + (f" ({', '.join(fb)})" if fb else '') + '.'
        auto[i] = (txt, [('R', sq(pl)), ('G', sq(best))])
    for _, i in strong[:cap]:
        if i in auto: continue
        bd = boards[i]; pl = bd.parse_san(sans[i]); fb = features(bd, pl)
        alt = P[i]['top'][1]
        side = 'brancas' if bd.turn == chess.WHITE else 'pretas'; sg = 1 if bd.turn == chess.WHITE else -1
        txt = f"Lance forte{' — ' + ', '.join(fb) if fb else ''}. É o melhor segundo o motor ({adv(P[i]['top'][0][1], sg, side)}); a alternativa {alt[0]} daria {adv(alt[1], sg, side, True)}."
        auto[i] = (txt, [('G', sq(pl))])
    # PGN com comentários
    parts = []; key = []
    for i, s in enumerate(sans):
        if i % 2 == 0: parts.append(f"{i // 2 + 1}.")
        parts.append(s)
        c = None
        if i in notes: c = notes[i]
        elif i in auto:
            txt, shapes = auto[i]; c = txt + ' [%cal ' + ','.join(br + m for br, m in shapes) + ']'
        if c: parts.append('{' + c.replace('}', ')').replace('{', '(') + '}'); key.append(i)
    parts.append(res)
    pgn = ' '.join(parts)
    # quiz: 3 lances do vencedor
    cand = [i for i in key if boards[i].turn == winner] + [i for _, i in strong] + \
           sorted([i for i in range(10, len(sans)) if boards[i].turn == winner], key=lambda i: -(E[i + 1] - E[i]) * (1 if winner else -1))
    seen = []; quiz = []
    for i in cand:
        if i in seen or i < 8: continue
        bd = boards[i]; played = sans[i]
        opts = [m for m, _ in P[i]['top'] if m != played][:2]
        if len(opts) < 2:
            extra = sorted((bd.san(m) for m in bd.legal_moves if bd.san(m) != played and bd.san(m) not in opts))
            opts += extra[:2 - len(opts)]
        if len(opts) < 2: continue
        seen.append(i)
        rnd = int(hashlib.md5(f"{gid}{i}".encode()).hexdigest(), 16) % 3
        options = opts[:2]; options.insert(rnd, played)
        surname = wname.split(' (')[0].split()[-1]
        expl = notes.get(i) or (auto[i][0] if i in auto else f"Na partida, {surname} jogou {played}.")
        expl = re.sub(r'\s*\[%[^\]]*\]', '', expl)
        quiz.append(dict(type='position', game=gid, moveNo=i // 2 + 1, color='w' if bd.turn else 'b',
                         q=f"Qual lance {surname} jogou aqui?", options=options, answer=rnd, explain=expl))
        if len(quiz) == 3: break
    # Adivinhe o lance: alternativas aceitáveis (até 0,6 peão do lance jogado)
    alts = {}
    for i, s in enumerate(sans):
        if boards[i].turn != winner or i < 6: continue
        sign = 1 if winner == chess.WHITE else -1
        ok = [m for m, cp in P[i]['top'] if m != s and (E[i + 1] - cp) * sign <= 60]
        if ok: alts[str(i)] = ok
    year = int(g['date'][:4])
    era = 'romantica' if year < 1886 else 'classica' if year < 1946 else 'posguerra' if year < 1991 else 'moderna' if year < 2010 else 'atual'
    theme = g['theme'] if g['src'] == 'famosa' else auto_theme(boards, mistakes, strong, sans)
    level = g['level'] if g['src'] == 'famosa' else ('intermediario' if len(sans) <= 80 else 'avancado')
    rnd = g['round'] if g['round'] not in ('?', '-', '') else None
    site = g['site']
    ev = g['event']
    color = 'brancas' if winner == chess.WHITE else 'pretas'
    if h:
        ctx, why, lessons = h['ctx'], h['why'], h['lessons']
    else:
        if g['src'] == 'mundial':
            ctx = f"Partida do Campeonato Mundial de {year} ({ev}{', partida ' + rnd if rnd else ''}), em {site}."
        else:
            ctx = f"Partida do evento {ev}{', rodada ' + rnd if rnd else ''}, em {site}, {year}."
        why = f"Vitória de {wname} com as {color} em {len(sans) // 2 + len(sans) % 2} lances."
        lessons = []
        if mistakes:
            i = mistakes[0][1]
            lessons.append(f"Um erro mudou a partida: depois de {i // 2 + 1}.{'..' if i % 2 else ''} {sans[i]}, a avaliação foi de {fmt(E[i])} para {fmt(E[i + 1])}. Confira as ameaças antes de cada lance.")
        if strong:
            i = strong[0][1]
            lessons.append(f"Em {i // 2 + 1}.{'..' if i % 2 else ''} {sans[i]}, só um lance mantinha a vantagem: procure os lances forçantes (xeques, capturas e ameaças).")
        lessons.append(THEME_LESSON[theme])
    opening = opening_of(sans)
    names = [g['white'], g['black'], W, B]
    data = dict(id=gid, white=W, black=B, year=year, event=ev, site=site, round=rnd, result=res,
                why=why, context=ctx, lessons=lessons, theme=theme, era=era, level=level, group=g['src'],
                opening=opening, masters=masters_of(names), plies=len(sans), key=key, pgn=pgn,
                guess=dict(side='w' if winner == chess.WHITE else 'b', alts=alts), quiz=quiz,
                source='PgnMentor (espelho em github.com/rozim/ChessData)')
    return data

THEME_LESSON = {
 'final': 'No final, o rei ativo e os peões passados decidem.',
 'sacrificio': 'Um sacrifício certo troca material por tempo, linhas abertas ou ataque ao rei.',
 'ataque': 'Ataques ao rei funcionam quando mais peças atacam do que defendem.',
 'posicional': 'Pequenas vantagens (casas fortes, peças melhores, fraquezas fixas) somadas vencem partidas.',
 'combinacao': 'Combinações nascem de peças ativas e de fraquezas do adversário.',
 'defesa': 'Defender com precisão e contra-atacar no momento certo também vence.',
 'miniatura': 'Na abertura, desenvolvimento e segurança do rei vêm antes do material.',
 'maquina': 'Computadores são implacáveis em posições táticas: cada imprecisão é punida.',
}
def auto_theme(boards, mistakes, strong, sans):
    if not mistakes and not strong: return 'posicional'
    i = (mistakes or strong)[0][1]
    bd = boards[i]
    pieces = sum(VAL[p.piece_type] for p in bd.piece_map().values() if p.piece_type not in (chess.PAWN, chess.KING))
    if pieces <= 26: return 'final'
    if strong and is_sac(boards[strong[0][1]], boards[strong[0][1]].parse_san(sans[strong[0][1]])): return 'sacrificio'
    after = boards[i].copy(); after.push_san(sans[i])
    if any(after.is_check() for _ in [0]): return 'ataque'
    return 'posicional'

os.makedirs(OUT, exist_ok=True)
for f in glob.glob(os.path.join(OUT, '*.json')): os.remove(f)
index = []
for gid in sorted(raw):
    if gid not in an: print('sem análise:', gid); continue
    d = build(gid, raw[gid])
    json.dump(d, open(os.path.join(OUT, gid + '.json'), 'w'), ensure_ascii=False, indent=1); open(os.path.join(OUT, gid + '.json'), 'a').write('\n')
    index.append({k: d[k] for k in ('id', 'white', 'black', 'year', 'event', 'result', 'theme', 'era', 'level', 'group', 'masters', 'plies')} | {'opening': {k: d['opening'][k] for k in ('id', 'family', 'name', 'eco') if k in d['opening']}, 'why': d['why']})
json.dump(index, open(os.path.join(OUT, 'index.json'), 'w'), ensure_ascii=False, indent=1)
import collections
print(len(index), collections.Counter(x['theme'] for x in index), collections.Counter(x['era'] for x in index), collections.Counter(x['level'] for x in index))
print('com abertura do repertório:', sum('id' in x['opening'] for x in index), 'com mestre:', sum(bool(x['masters']) for x in index))
