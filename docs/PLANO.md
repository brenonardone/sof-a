# Plano do Sofía

Sofía é um app web estático (sem backend) para estudar xadrez: aberturas e táticas.
Tudo roda no navegador, funciona offline (PWA) e o progresso fica no `localStorage`.

## Estrutura de pastas

```
sofia/
├── .github/workflows/
│   ├── ci.yml          # lint + typecheck + testes em pull requests
│   ├── deploy.yml      # push na main → build + testes + GitHub Pages
│   └── puzzles.yml     # semanal/manual → regenera puzzles do Lichess e abre PR
├── data/
│   ├── openings/       # um JSON por abertura (árvore de lances + comentários)
│   └── puzzles/        # JSONs gerados por tema (Lichess, CC0) + index.json
├── docs/               # plano, formato dos dados, acessibilidade, prints
├── public/             # ícones, favicon (copiados como estão)
├── scripts/
│   └── build-puzzles.mjs  # filtra o CSV do Lichess → data/puzzles/*.json
├── src/
│   ├── main.ts         # ponto de entrada, roteador por hash
│   ├── i18n/           # dicionários (pt-BR) e função t()
│   ├── core/           # lógica pura e testável
│   │   ├── srs.ts         # repetição espaçada (SM-2)
│   │   ├── moves.ts       # parser de lances em texto (pt/en/UCI) e fala
│   │   ├── openings.ts    # árvore de aberturas → cartões de treino
│   │   ├── puzzles.ts     # carregamento, seleção diária, níveis
│   │   ├── storage.ts     # localStorage + exportar/importar
│   │   └── stats.ts       # sequência de dias, acertos, histórico
│   ├── ui/             # componentes de interface
│   │   ├── dom.ts         # helper h() mínimo
│   │   ├── board.ts       # chessground + teclado + texto + aria-live
│   │   └── charts.ts      # gráficos SVG (barras/linha) sem biblioteca
│   ├── views/          # telas: início, aberturas, táticas, progresso, ajustes
│   └── styles/         # CSS (temas claro/escuro/alto contraste/daltonismo)
└── tests/              # testes unitários (Vitest)
```

## Decisões

- **Vite + TypeScript vanilla**: sem framework, só um helper `h()` para criar DOM.
- **chess.js** valida lances; **chessground** desenha o tabuleiro.
- **Roteamento por hash** (`#/taticas`): funciona no GitHub Pages sem configuração.
- **Dados**: aberturas são importadas no bundle (pequenas); puzzles são carregados
  sob demanda por tema (chunks separados, cacheados pelo service worker).
- **PWA** com `vite-plugin-pwa` (Workbox): pré-cache de tudo → offline.
- **Repetição espaçada**: SM-2 simplificado; um cartão por posição de abertura
  (lance do usuário) e por puzzle errado.
- **Acessibilidade**: clique/toque para mover, cursor de teclado no tabuleiro,
  entrada de lances por texto (`e4`, `Cf3`, `O-O`, `e2e4`), anúncios via
  `aria-live`, temas claro/escuro/alto contraste, paleta para daltonismo.

## Ordem de implementação

1. Esqueleto + deploy no Pages ("Olá, Sofía")
2. Tabuleiro (chessground + teclado + texto)
3. Táticas (script do Lichess + telas)
4. Aberturas (aprender + treinar + SM-2)
5. Progresso (início + gráficos)
6. PWA
7. Revisão de acessibilidade (Lighthouse ≥ 95)
