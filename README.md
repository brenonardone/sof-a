# Sofía ♞

**Estudo de xadrez prático, acessível e gratuito.** Aberturas e táticas, direto no
navegador, no celular ou no computador, mesmo offline. Sem conta, sem anúncios, sem
servidor: seu progresso fica no seu aparelho.

<p align="center">
  <img src="docs/prints/inicio.png" alt="Tela inicial com sequência de dias, acertos e posições para revisar" width="49%">
  <img src="docs/prints/taticas.png" alt="Puzzle de garfo com a dica marcando a peça a mover" width="49%">
</p>
<p align="center">
  <img src="docs/prints/aberturas-aprender.png" alt="Modo Aprender da Abertura Italiana com explicação do lance" width="49%">
  <img src="docs/prints/progresso.png" alt="Gráficos de atividade e acertos" width="49%">
</p>
<p align="center">
  <img src="docs/prints/celular-escuro.png" alt="Treino da Caro-Kann no celular com tema escuro" width="260">
</p>

## O que tem

### Aberturas
- Repertório em árvore: **Italiana, Ruy López, Londres, Gambito da Dama** (brancas) e
  **Siciliana, Francesa, Caro-Kann, Escandinava** (pretas), com várias linhas cada.
- **Aprender**: lance a lance, com explicação curta em português. Nas bifurcações você
  escolhe a continuação.
- **Treinar**: o Sofía joga o adversário e você acha o lance do repertório. Errou? Ele
  mostra a resposta certa com uma seta.
- **Repetição espaçada** (SM-2 simplificado) por posição: o que você erra volta antes;
  o que você sabe espaça.

### Táticas
- Cerca de **5.000 puzzles** da [Lichess Puzzle Database](https://database.lichess.org/#puzzles) (CC0),
  em 12 temas: mate em 1/2/3, mate no corredor, garfo, cravada, espeto, ataque descoberto,
  xeque duplo, desvio, atração e peça solta.
- Três níveis: **iniciante** (< 1400), **intermediário** (1400–1899), **avançado** (≥ 1900).
- Feedback imediato, **dica** opcional e botão **ver solução**.
- **Sequência diária** (10 puzzles do seu nível) e **Revisar erros**.

### Progresso
- Sequência de dias, % de acertos e posições para revisar hoje.
- Gráficos de barras e de linha em SVG puro (sem biblioteca), com tabela alternativa.
- **Exportar/importar** o progresso em JSON (para trocar de aparelho ou fazer backup).

### Acessibilidade
- Mobile-first, botões com pelo menos 48 px.
- Mover peças com **toque/clique** (origem → destino), **arraste** ou **teclado**:
  setas movem o cursor, Enter/Espaço seleciona, Esc cancela.
- **Digitar lances**: `e4`, `Cf3`, `Bxc4`, `O-O`, `e8=D`, ou UCI `e2e4`. Aceita letras em
  português (R, D, T, B, C) e em inglês (K, Q, R, B, N).
- Lances e feedback anunciados para **leitores de tela** (`aria-live`).
- Tema claro/escuro, **alto contraste**, tabuleiro para **daltonismo** (azul/laranja,
  sem depender de vermelho/verde) e peças com contorno reforçado.
- Interface em pt-BR, pronta para outros idiomas (`src/i18n`).
- Lighthouse Acessibilidade: **100** nas telas principais.

Mais detalhes em [docs/ACESSIBILIDADE.md](docs/ACESSIBILIDADE.md).

## Rodar localmente

Requer Node.js 20 ou mais novo.

```bash
npm install
npm run dev        # http://localhost:5173
```

Outros comandos:

```bash
npm test           # testes unitários (Vitest)
npm run lint       # ESLint + checagem de tipos
npm run build      # gera dist/ (com service worker)
npm run preview    # serve dist/ localmente
```

### Regenerar os puzzles

```bash
curl -LO https://database.lichess.org/lichess_db_puzzle.csv.zst
npm run puzzles -- lichess_db_puzzle.csv.zst --per-bucket 160
```

Precisa do comando `zstd` instalado (ou passe o CSV já descompactado). O workflow
`puzzles.yml` faz isso toda semana e abre um pull request.

## Estrutura

```
data/openings/   aberturas (JSON com linhas em PGN)
data/puzzles/    puzzles gerados por tema + index.json
scripts/         build-puzzles.mjs (CSV do Lichess → JSON)
src/core/        lógica pura e testada (SM-2, lances, aberturas, puzzles, estatísticas)
src/ui/          tabuleiro acessível, gráficos, helpers de DOM
src/views/       telas
src/i18n/        textos da interface
tests/           testes unitários
docs/            plano, formatos, acessibilidade, prints
```

## Como contribuir

1. Faça um fork e crie um branch.
2. `npm install`, faça a mudança, rode `npm run lint && npm test`.
3. Abra um pull request explicando o que mudou. O CI roda lint, testes e build.

Ideias bem-vindas: novas aberturas e linhas, melhorar explicações, traduções, testes
com leitores de tela (NVDA, VoiceOver, TalkBack), novos temas de tabuleiro.

### Como adicionar uma abertura

Crie `data/openings/<id>.json`. O `id` deve ser igual ao nome do arquivo:

```json
{
  "id": "vienense",
  "name": "Abertura Vienense",
  "eco": "C25–C29",
  "side": "white",
  "level": "iniciante",
  "description": "Frase curta sobre a ideia da abertura.",
  "lines": [
    {
      "name": "Gambito Vienense",
      "pgn": "1. e4 {Ocupa o centro.} e5 2. Nc3 {Prepara f4.} Nf6 3. f4 {O gambito.}"
    }
  ]
}
```

| Campo | Descrição |
| --- | --- |
| `id` | Identificador, igual ao nome do arquivo (letras minúsculas e hífens). |
| `name` | Nome exibido. |
| `eco` | Código ECO ou faixa. |
| `side` | Lado que o usuário treina: `"white"` ou `"black"`. |
| `level` | `"iniciante"`, `"intermediario"` ou `"avancado"`. |
| `description` | Uma ou duas frases sobre os planos. |
| `lines` | Lista de linhas. Cada uma tem `name` e `pgn`. |

Regras do `pgn`:
- Lances em **SAN em inglês** (`Nf3`, `Bxc4`, `O-O`). Na tela eles aparecem em português.
- Comentários entre `{chaves}` logo **depois** do lance que explicam.
- Cada linha começa do lance 1. Lances em comum entre linhas viram uma árvore
  automaticamente, e o comentário só precisa aparecer uma vez.
- Depois de criar o arquivo, rode `npm test`: o teste joga todos os lances com o
  chess.js e aponta qualquer lance ilegal.

Formato completo em [docs/formato-aberturas.md](docs/formato-aberturas.md).

## Licença e créditos

Sofía é software livre sob a **GNU GPL v3.0 ou posterior** (veja [LICENSE](LICENSE)),
compatível com o chessground.

- Puzzles: [Lichess Puzzle Database](https://database.lichess.org/#puzzles), domínio
  público (CC0). Obrigado ao [Lichess](https://lichess.org) e à sua comunidade.
- Regras e validação de lances: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause).
- Tabuleiro: [chessground](https://github.com/lichess-org/chessground) (GPL-3.0), do Lichess.
- Peças: conjunto *cburnett* (Colin M.L. Burnett, GPLv2+/CC BY-SA), incluído no chessground.
