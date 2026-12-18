# Formato das aberturas

Cada família de aberturas é um arquivo JSON em `data/openings/<id>.json`.
O nome do arquivo deve ser igual ao `id`. Para adicionar uma abertura,
copie um arquivo parecido, troque os dados e rode:

```bash
npm run openings
```

O script `scripts/build-openings.mjs` confere tudo com o chess.js e **falha**
(o build e o CI também) se houver lance ilegal, campo faltando ou variante
repetida. Os testes (`npm test`) também conferem que todo lance marcado
com `#` é mesmo xeque-mate.

## Campos

| Campo      | Obrigatório | Descrição |
|------------|-------------|-----------|
| `id`       | sim | Identificador em minúsculas, com hífens (`gambito-do-rei`). Igual ao nome do arquivo. |
| `name`     | sim | Nome em português (`"Gambito do Rei"`). |
| `eco`      | sim | Código(s) ECO, texto livre (`"C30–C39"`). |
| `side`     | sim | Lado que o usuário treina: `"white"` ou `"black"`. |
| `level`    | sim | `"iniciante"`, `"intermediario"` ou `"avancado"`. |
| `group`    | sim | Família do 1º lance: `"e4"`, `"d4"` ou `"flanco"`. |
| `idea`     | sim | A ideia central, em até duas frases. |
| `plan`     | sim | Lista com o plano de jogo (2 a 4 itens curtos). |
| `mistakes` | sim | Lista de erros comuns (2 a 4 itens). |
| `structure` | não | Estruturas de peões típicas da família, em uma ou duas frases. |
| `planOther` | não | Plano do outro lado (o adversário de quem treina), 2 a 4 itens curtos. |
| `catalog`  | não | Nomes (em inglês) do [catálogo do Lichess](https://github.com/lichess-org/chess-openings) que pertencem à família. Ajuda a busca. |
| `lines`    | sim | De 3 a 8 variantes: `{ "name": "...", "pgn": "..." }`. Cada uma com pelo menos 6 lances (meios-lances). |
| `traps`    | não | Armadilhas famosas: `{ "name", "side", "summary", "pgn" }`. `side` é quem aplica a armadilha. |

## PGN das variantes

- Sempre a partir da posição inicial, com números de lance: `1. e4 e5 2. Nf3`.
- Lances em notação inglesa (N, B, R, Q, K). O app mostra em português.
- Comentário depois do lance, entre chaves: `2. Nf3 {Ataca e5.}`.
  Escreva o **porquê**: a ideia, o plano, a casa-chave ou a estrutura.
- Setas e casas no tabuleiro, dentro do comentário:
  - `[%cal Gc4f7]`: seta verde de c4 para f7. Várias: `[%cal Gc4f7,Rd8h4]`.
  - `[%csl Rf7]`: destaca a casa f7 em vermelho.
  - Cores: `G` verde (ideia), `R` vermelho (ameaça/fraqueza), `B` azul, `Y` amarelo.
- Variações entre parênteses são ignoradas: crie outra variante em `lines`.
- Lances em comum entre variantes viram uma árvore: o comentário vale para o
  primeiro lugar em que aparece.

## Exemplo mínimo

```json
{
  "id": "minha-abertura",
  "name": "Minha Abertura",
  "eco": "C50",
  "side": "white",
  "level": "iniciante",
  "group": "e4",
  "idea": "Desenvolver rápido e atacar f7.",
  "plan": ["Desenvolver cavalos e bispos.", "Rocar cedo."],
  "mistakes": ["Mexer a dama cedo demais."],
  "lines": [
    { "name": "Principal", "pgn": "1. e4 {Centro. [%csl Ge4]} e5 2. Nf3 Nc6 3. Bc4 {Mira f7. [%cal Gc4f7]} Bc5" },
    { "name": "Contra 3...Nf6", "pgn": "1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. d3" },
    { "name": "Contra 2...d6", "pgn": "1. e4 e5 2. Nf3 d6 3. d4 exd4" }
  ],
  "traps": [
    { "name": "Mate do Pastor", "side": "white", "summary": "Dama e bispo atacam f7.", "pgn": "1. e4 e5 2. Bc4 Nc6 3. Qh5 Nf6 4. Qxf7#" }
  ]
}
```

## Catálogo ECO

`data/eco/catalog.json` tem cerca de 3.900 aberturas do repositório
[lichess-org/chess-openings](https://github.com/lichess-org/chess-openings)
(domínio público, CC0). Ele mostra o nome oficial da posição no modo
Aprender. Para atualizá-lo:

```bash
npm run openings:catalog
```
