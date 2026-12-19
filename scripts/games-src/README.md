# Partidas comentadas: como os dados são gerados

Gera `data/games/<id>.json` e `data/games/index.json`. Formato em `docs/formato-partidas.md`.

Precisa de Python 3 com `python-chess` e do Stockfish (`/usr/games/stockfish`). Rode numa pasta de trabalho
fora do repositório (os arquivos intermediários são grandes):

```bash
# 1. Fonte dos lances: espelho do PgnMentor no GitHub (só a pasta PgnMentor, ~560 MB)
git clone --depth 1 --filter=blob:none --sparse https://github.com/rozim/ChessData && (cd ChessData && git sparse-checkout set PgnMentor)
# 2. Catálogo de aberturas do Lichess (CC0), para o nome da abertura
mkdir eco && for f in a b c d e; do curl -sfo eco/$f.tsv https://raw.githubusercontent.com/lichess-org/chess-openings/master/$f.tsv; done
# 3. Índice dos cabeçalhos, seleção e extração dos lances
python3 index.py ChessData/PgnMentor
PGNMENTOR=ChessData/PgnMentor python3 extract.py        # → raw1.json
# 4. Análise com o Stockfish (profundidade 13, 3 linhas) em 4 processos (~25 min)
for i in 0 1 2 3; do python3 analyze.py $i 4 & done; wait   # → an.0.json … an.3.json
# 4b. Fase 4: completa cada mestre com vitórias clássicas até ter 3 partidas, e analisa só as novas
PGNMENTOR=ChessData/PgnMentor python3 extract2.py /caminho/do/repositorio/data/games/index.json
for i in 0 1 2 3; do python3 analyze_new.py $i 4 & done; wait   # → an.p40.json … an.p43.json
# 5. Geração dos JSON do app
ECO_TSV=eco python3 build.py /caminho/do/repositorio
```

- `sel.py`: a lista das partidas famosas (escolhidas à mão).
- `extract.py`: além da lista, escolhe partidas dos matches pelo título mundial (uma vitória por match),
  de jogadoras, de brasileiros e da nova geração (vitórias em ritmo clássico contra os adversários de maior rating).
- `hand.py`: contexto, motivo da fama, lições e comentários escritos à mão. Todo lance citado em `notes` é
  conferido contra o PGN (o script falha se não bater).
- `build.py`: comentários automáticos nos momentos críticos (erros que mudam a avaliação e lances únicos),
  quiz de 3 posições, alternativas do "Adivinhe o lance", abertura do repertório e mestres ligados.

Depois de gerar, rode `npm test`: os testes jogam todos os lances com o chess.js e conferem quiz e links.
