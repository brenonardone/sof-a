# Formato das partidas comentadas e dos finais

## Partida (`data/games/<id>.json`)

Gerado por `scripts/games-src/build.py` (veja o README da pasta). Pode ser editado à mão: depois rode `npm test`.

| Campo | Tipo | Descrição |
|---|---|---|
| `id` | texto | Igual ao nome do arquivo. Ex.: `byrne-fischer-1956`. |
| `white`, `black` | texto | Nomes dos jogadores. |
| `year`, `event`, `site`, `round` | número / texto | Do cabeçalho do PGN. `round` pode ser `null`. |
| `result` | `1-0` ou `0-1` | Só partidas decisivas (o modo "Adivinhe o lance" joga pelo vencedor). |
| `context` | texto | Quem, onde, quando e o que estava em jogo. |
| `why` | texto | Por que a partida é famosa, em uma ou duas frases. |
| `lessons` | lista de textos | Lições da partida. |
| `theme` | texto | `ataque`, `sacrificio`, `combinacao`, `posicional`, `final`, `defesa`, `miniatura` ou `maquina`. |
| `era` | texto | `romantica` (até 1885), `classica` (1886–1945), `posguerra` (1946–1990), `moderna` (1991–2009), `atual`. |
| `level` | texto | `iniciante`, `intermediario` ou `avancado`. |
| `group` | texto | Coleção: `famosa`, `mundial`, `mulheres`, `brasileiros`, `jovens` ou `mestres` (partidas que completam a página de cada mestre). |
| `opening` | objeto | `eco` e `name` (catálogo do Lichess) e, se a partida passa por uma linha do repertório, `id` (família), `family`, `line` e `depth`. |
| `masters` | lista | Slugs de `data/masters` dos jogadores que têm página no app. |
| `plies` | número | Quantidade de meios-lances. |
| `key` | lista | Índices (0 = primeiro lance) dos lances comentados: os momentos-chave. |
| `pgn` | texto | Lances em notação inglesa, com comentários `{ }`, setas `[%cal Gc3d5]` e casas `[%csl Rf7]`. |
| `guess` | objeto | `side` (`w` ou `b`, o vencedor) e `alts`: por índice de lance, outros lances bons segundo o motor (valem 1 ponto). |
| `quiz` | lista | 3 perguntas `position` no mesmo formato do quiz dos mestres; `answer` aponta para o lance jogado. |
| `source` | texto | Origem dos lances. |

`data/games/index.json` é a lista resumida (para a tela de busca e filtros) e precisa conter todas as partidas.

### O que os testes conferem

- Todos os lances são legais (chess.js), o número de lances bate com `plies` e não há partidas repetidas.
- Momentos-chave têm comentário; o quiz tem 3 perguntas com opções legais e a resposta é o lance da partida.
- Alternativas do "Adivinhe o lance" são legais; links para aberturas e mestres existem.

### Pontuação do "Adivinhe o lance"

O usuário joga pelo vencedor a partir do 4º lance. Lance igual ao da partida: 3 pontos. Lance listado em
`guess.alts` (até 0,6 peão do lance jogado, segundo o Stockfish): 1 ponto. Outro lance: 0. O resultado é o
percentual sobre o máximo possível; o melhor resultado fica salvo no progresso.

## Final (`data/endgames.json`)

```json
{ "id": "lucena", "name": "Posição de Lucena", "fen": "1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1",
  "goal": "promote", "maxMoves": 15, "side": "w",
  "idea": "…", "rule": "…", "hint": "…" }
```

- `goal`: `mate` (dar mate), `promote` (promover mantendo a vitória), `capture` (capturar os peões mantendo a
  vitória), `stop` (alcançar e capturar o peão, como na regra do quadrado) ou `draw` (segurar `maxMoves` lances).
- `side`: lado do usuário; sem o campo, é o lado que joga no FEN.
- O adversário é o Stockfish (profundidade 14). Depois de cada lance, uma avaliação curta confere se a vitória
  escapou (menos de +1,5) ou se a defesa caiu (−3 ou pior).
- Confira cada posição nova com um motor antes de publicar: a de vitória precisa estar ganha e a de defesa, empatada.
