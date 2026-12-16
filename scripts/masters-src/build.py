"""Gera data/masters/<slug>.json a partir de masters.py e games.py.
Uso: python3 scripts/masters-src/build.py   (depois rode npm test para validar os PGNs)
"""
import json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, here)
from games import G
from masters import M
out = os.path.join(here, '..', '..', 'data', 'masters')
os.makedirs(out, exist_ok=True)
for f in os.listdir(out):
    if f.endswith('.json'): os.remove(os.path.join(out, f))
index = []
for m in M:
    d = dict(m)
    d['games'] = [dict(id=g, **G[g]) for g in m['games']]
    with open(os.path.join(out, m['slug'] + '.json'), 'w') as fh:
        json.dump(d, fh, ensure_ascii=False, indent=1)
        fh.write('\n')
    index.append(m['slug'])
print(len(index), 'mestres')
