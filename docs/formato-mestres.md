# Formato dos mestres

Cada mestre fica em `data/masters/<slug>.json`. Esses arquivos são **gerados** por
`scripts/masters-src/build.py` a partir de dois arquivos Python mais fáceis de editar:

- `scripts/masters-src/masters.py`: dados de cada mestre (uma chamada `add(...)` por mestre);
- `scripts/masters-src/games.py`: partidas famosas (dicionário `G`), reaproveitadas entre mestres.

```bash
python3 scripts/masters-src/build.py
```

```bash
npm test
```

O `npm test` roda `tests/masters.test.ts`, que reproduz **todas as partidas com chess.js**
(qualquer lance ilegal falha o CI e o deploy), confere que cada pergunta de posição tem
a resposta igual ao lance da partida e que todas as alternativas são lances legais,
e valida links para aberturas e temas táticos.

Você também pode editar o JSON à mão: o app só lê `data/masters/*.json`.

## Campos

| Campo | Tipo | Descrição |
|---|---|---|
| `slug` | texto | Identificador e nome do arquivo (`tal`, `judit-polgar`). Só minúsculas, números e hífen. |
| `name` | texto | Nome como aparece no app. |
| `born`, `died` | número / `null` | Anos de nascimento e morte (`null` se vivo). |
| `country` | texto | País ou países (`"União Soviética (Letônia)"`). |
| `era` | `precursores` \| `classicos` \| `moderna` \| `contemporaneos` \| `mulheres` \| `brasileiros` | Grupo na lista. |
| `title` | texto | Título mundial com anos, ou a principal conquista. |
| `summary` | 3 textos | Resumo em 3 linhas curtas. |
| `style` | `Tático` \| `Posicional` \| `Universal` \| `Dinâmico` \| `Defensivo/Prático` | Selo de estilo. |
| `traits` | 3 textos | Três características do estilo. |
| `profile` | `{tatico, posicional, dinamico, pratico}` de 0 a 3 | Perfil usado no quiz "Descubra seu estilo" (semelhança de cosseno). |
| `openings` | lista de `{id, side}` | Aberturas do repertório do app (`id` = nome do arquivo em `data/openings`), lado `white` ou `black`. |
| `openingsNote` | `favoritas` \| `estilo` | `favoritas`: aberturas que o mestre jogava. `estilo`: sugestões no estilo dele(a), quando não temos fonte confiável. |
| `lesson` | `{title, text}` | "Lição do mestre": um princípio em linguagem simples. |
| `games` | lista de partidas | Ver abaixo. Pode ser vazia. |
| `famous` | textos | Avisos ou partidas citadas sem PGN. |
| `quiz` | 3 perguntas | Ver abaixo. |
| `themes` | lista de temas | Temas de puzzles para "Treinar no estilo de…" (mesmos nomes de `src/core/puzzles.ts`, ex.: `sacrifice`, `fork`, `rookEndgame`). |
| `verify` | textos | Fatos que ainda precisam ser conferidos. Aparecem em `docs/fontes.md`. |
| `photo` | `{src, credit, license}` (opcional) | Foto de domínio público ou licença livre. Sem ela, o app mostra um avatar com as iniciais. |

### Foto (opcional)

Use apenas imagens de domínio público ou com licença livre (Wikimedia Commons).
Salve o arquivo em `public/masters/<slug>.jpg` (pequeno, ~200×200) e preencha:

```json
"photo": { "src": "masters/tal.jpg", "credit": "Autor / Wikimedia Commons", "license": "Domínio público" }
```

O crédito aparece na página do mestre.

### Partida (`games`)

```json
{
  "id": "tal-larsen",
  "white": "Mikhail Tal", "black": "Bent Larsen",
  "year": 1965, "event": "Bled, Torneio de Candidatos (partida 10)", "result": "1-0",
  "why": "Por que a partida é famosa, em uma frase.",
  "pgn": "1. e4 c5 2. Nf3 ... 16. Nd5 {Comentário curto. [%cal Gc3d5]} exd5 ... 1-0"
}
```

- PGN em notação **inglesa** (`N`, `B`, `R`, `Q`, `K`), como o chess.js espera. O app mostra em português.
- Comentários entre `{ }` aparecem no lance. Setas: `[%cal Gc3d5]` (G verde, R vermelho, B azul, Y amarelo); casas: `[%csl Rf7]`.
- Variantes entre parênteses são ignoradas.

### Pergunta do quiz (`quiz`)

Texto:

```json
{ "type": "text", "q": "Qual era o apelido de Tal?", "options": ["O mago de Riga", "…"], "answer": 0, "explain": "…" }
```

Posição de uma partida do próprio mestre (o tabuleiro mostra a posição antes do lance):

```json
{ "type": "position", "game": "tal-larsen", "moveNo": 16, "color": "w",
  "q": "Qual lance Tal jogou aqui?", "options": ["Nd5", "Ne2", "Kb1"], "answer": 0, "explain": "…" }
```

`answer` é o índice da opção certa e precisa ser o lance jogado na partida.
As alternativas ficam em notação inglesa; o app converte para português.

## Quiz "Descubra seu estilo"

`data/style-quiz.json` tem 10 perguntas. Cada opção soma pontos nas quatro dimensões
(`tatico`, `posicional`, `dinamico`, `pratico`). O perfil final é comparado com o
`profile` de cada mestre, e o app mostra os três mais parecidos.
