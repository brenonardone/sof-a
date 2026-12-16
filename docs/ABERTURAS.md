# Formato dos dados

## Aberturas (`data/openings/*.json`)

Cada arquivo descreve uma abertura. Veja o exemplo e a tabela de campos no
[README](../README.md#como-adicionar-uma-abertura).

### Como vira árvore

As linhas são lidas na ordem e unidas por prefixo comum:

```
Linha A: 1. e4 e5 2. Nf3 Nc6
Linha B: 1. e4 e5 2. Bc4 Nf6
```

vira

```
e4 ─ e5 ┬─ Nf3 ─ Nc6
        └─ Bc4 ─ Nf6
```

- O primeiro comentário encontrado para um lance é o que vale.
- No modo **Treinar**, os lances do lado `side` são os que o usuário precisa achar. Se
  houver mais de um lance do usuário na mesma posição, qualquer um é aceito.
- Nos lances do adversário, o app escolhe o ramo com mais posições pendentes de revisão
  (com um pouco de acaso).

### Repetição espaçada

Cada posição em que o usuário joga vira um cartão, com a chave
`<id-da-abertura>|<FEN sem contadores>`. Transposições dentro da mesma abertura
compartilham o cartão. O algoritmo fica em `src/core/srs.ts`:

| Resultado | Qualidade SM-2 |
| --- | --- |
| Acertou de primeira | 5 |
| Acertou com dica | 3 |
| Acertou depois de errar | 2 |
| Errou / viu a resposta | 1 |

Intervalos: 1 dia, 3 dias, depois `intervalo × facilidade`. Errar volta para 1 dia.

## Puzzles (`data/puzzles/*.json`)

Gerados por `scripts/build-puzzles.mjs`. **Não edite à mão**: o workflow semanal
sobrescreve os arquivos.

```json
{
  "theme": "fork",
  "fields": ["id", "fen", "moves", "rating", "themes"],
  "puzzles": [
    ["0000D", "5rk1/...", "d3d6 f8d8 d6d8 f6d8", 1460, "advantage endgame fork short"]
  ]
}
```

- `fen`: posição **antes** do lance do adversário.
- `moves`: lances em UCI. O primeiro é do adversário; o resto é a solução, alternando os lados.
- Como no Lichess, qualquer lance que dê xeque-mate também é aceito.

Seleção: para cada tema e nível ficam até `--per-bucket` puzzles com desvio de rating
≤ 90, popularidade ≥ 85 e pelo menos 300 tentativas. A escolha usa o menor hash do ID,
então é estável de uma semana para a outra.

## Progresso (`localStorage`, chave `sofia:v1`)

O arquivo exportado é o mesmo objeto: `version`, `settings`, `openingCards`,
`puzzles`, `activity` (por dia), `themeStats` e `daily`. Veja `src/core/storage.ts`.
