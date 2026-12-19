# Desempenho e qualidade — medições

Como medir de novo:

```bash
npm run build
npm run size          # tamanho do carregamento inicial (falha acima de 32 kB gzip)
npm run test:coverage # cobertura de src/core
npm run e2e           # Playwright: fluxos, axe (acessibilidade), offline e responsividade
npm run lhci          # Lighthouse CI nas 10 telas principais (precisa do Chrome/Chromium)
```

Lighthouse medido localmente (Chromium sem interface, perfil "celular" padrão do Lighthouse,
um teste por tela). Os números variam um pouco de uma execução para outra.

## Antes e depois

| Métrica | v2.1.0 (antes) | Agora |
|---|---|---|
| Testes unitários | 178 | 270 |
| Testes de ponta a ponta (Playwright) | 0 | 84 (+30 pulados de propósito) |
| Cobertura de `src/core` (instruções) | não medida | 93% (linhas 96%, funções 95%, ramos 82%) |
| Carregamento inicial (JS + CSS, gzip) | 23,5 kB | 27,7 kB |
| JS inicial (gzip) | 13,3 kB | 17,3 kB (pico de 24,6 kB com o Zod, antes da troca) |
| Lighthouse acessibilidade | 100 | 100 em todas as telas medidas |
| Lighthouse desempenho | 95–96 (6 telas) | 94–100 (12 telas; ver tabela abaixo) |
| CLS (deslocamento de layout) | até 0,22 | 0 em todas |

O JS inicial cresceu 4 kB por causa do que ficou nele de propósito: validação do progresso salvo
(feita ao abrir o app), tela de erro, avisos e o roteador com esqueletos de carregamento.

## Lighthouse por tela (agora)

| Tela | Acessibilidade | Desempenho | LCP | TBT |
|---|---|---|---|---|
| Início | 100 | 98 | 2,2 s | 70 ms |
| Aberturas | 100 | 98 | 2,1 s | 130 ms |
| Aprender (Italiana) | 100 | 97 | 2,0 s | 160 ms |
| Treinar (Italiana) | 100 | 98 | 2,1 s | 120 ms |
| Táticas | 100 | 100 | 1,7 s | 30 ms |
| Puzzle (garfo) | 100 | 99 | 2,2 s | 60 ms |
| Sequência diária | 100 | 94 | 3,0 s | 60 ms |
| Mestres | 100 | 99 | 2,1 s | 40 ms |
| Mestre (Tal) | 100 | 98 | 2,1 s | 120 ms |
| Progresso | 100 | 99 | 2,0 s | 20 ms |
| Ajustes | 100 | 100 | 1,7 s | 10 ms |
| Trilhas | 100 | 100 | 1,9 s | 20 ms |

A Sequência diária ainda fica abaixo de 95: ela precisa de 10 arquivos de tema antes de mostrar o
primeiro puzzle. Quando os puzzles forem divididos por faixa de rating (fase de conteúdo), cada
arquivo fica com cerca de um terço do tamanho.

## O que foi feito

- **Zod trocado por um validador mínimo** (`src/core/guard.ts`, mesma interface) no app: o JS inicial
  caiu de 24,6 para 17,3 kB gzip. Um teste compara o validador com o Zod amostra a amostra.
- **Lista de aberturas:** só monta a árvore das aberturas já começadas, e em fatias curtas depois de
  desenhar a lista (bloqueio de 1 s → 130 ms).
- **Árvore de abertura:** o começo comum das variantes é reaproveitado sem passar pelo chess.js
  (Italiana: 24 → 8,5 ms; todas as 44: 300 → 189 ms, medido no Node).
- **Catálogo ECO (385 kB)** baixado como JSON puro e só depois da tela pronta.
- **Sequência diária** carrega só os 10 temas sorteados (antes, os 18). O sorteio é o mesmo (testado).
- **Rodapé abaixo da dobra** enquanto a tela carrega: CLS de 0,125 para 0.
- **Conquistas** carregadas depois da primeira tela.
- Telas, temas de puzzle, Stockfish e catálogo já eram carregados sob demanda; continuam assim.

## Depois da ampliação de conteúdo (fases 1 a 5)

Medido com Lighthouse CI (`npm run lhci`), celular simulado, build de produção:

| Tela | Acessibilidade | Desempenho |
|---|---|---|
| Início | 100 | 98 |
| Aberturas | 100 | 99 |
| Aprender (Italiana) | 100 | 95 |
| Táticas | 100 | 98 |
| Puzzle (garfo) | 100 | 98 |
| Sequência diária | 100 | 95 |
| Mestres | 100 | 97 |
| Mestre (Tal) | 100 | 97 |
| Mestre (Anderssen) | 100 | 97 |
| Partidas | 100 | 96 |
| Trilhas | 100 | 98 |
| Progresso | 100 | 99 |
| Ajustes | 100 | 100 |

Carregamento inicial: 29,2 kB gzip (orçamento 32 kB). Os dados novos (partidas, mestres, busca, glossário)
entram só quando a tela ou a busca são abertas, e todos ficam no precache do PWA para uso offline.
