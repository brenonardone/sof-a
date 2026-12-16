# Plano v2: mais prático, mais instrutivo, Mestres e redesign

## Ordem dos commits

1. **Correções**: overflow horizontal (360/768/1280 px), foco programático sem
   contorno no `h1`, "Acertos 0%" + incentivo, estados vazios com ação, cartões de
   altura igual com botões na base.
2. **Redesign (tokens + navegação)**: `src/styles/tokens.css` (cores, espaços de 8 px,
   raios, sombras, temas claro/escuro/alto contraste), topo fino transparente no
   desktop, barra inferior com ícones Lucide no celular, tabuleiro sálvia/creme.
3. **Catálogo do Lichess**: `scripts/build-openings.mjs` baixa o
   `lichess-org/chess-openings` (CC0), gera `data/eco/catalog.json` e valida todas as
   aberturas (lances legais, sem linhas duplicadas, campos obrigatórios). Roda no
   `prebuild` e na Action: lance ilegal quebra o build.
4. **Biblioteca de aberturas**: 44 famílias em `data/openings/*.json`, com lado,
   nível, ECO, grupo (1.e4/1.d4/flanco), ideia, plano, erros comuns, armadilhas e
   3 a 8 variantes comentadas. Setas e casas em `[%cal]`/`[%csl]` dentro dos
   comentários. Esquema em `docs/formato-aberturas.md`.
5. **Instrutivo**: comentário automático ("ideia geral") quando o lance não tem
   comentário escrito, setas no tabuleiro, "Ver armadilha", explicação ao errar,
   dicas progressivas (peça → casa → resposta), glossário acessível de qualquer tela.
6. **Táticas**: novos temas (sacrifício, remoção do defensor, mate de Anastasia,
   promoção, final de torres, xeque descoberto e outros), "Aprenda o padrão" (regra de
   ouro + 3 exemplos guiados), explicação e replay animado depois de cada puzzle,
   modo adaptativo com rating, cronômetro opcional.
7. **Prático**: busca e filtros nas aberturas, favoritos, "Continuar de onde
   parei", modos de treino (linha única, todas, relâmpago, escolher a cor),
   importar PGN próprio, trilhas guiadas com meta diária em minutos, atalhos
   (←/→, espaço = dica, F = virar, ? = ajuda), Stockfish WASM sob demanda.
8. **Progresso**: acertos por tema e por abertura, evolução semanal, heatmap de dias,
   "Pontos fracos" com "Treinar agora", formato de exportação versionado (v2, com
   migração da v1).
9. **Mestres**: aba "Mestres" com 27 jogadores (`data/masters/*.json`, esquema em
   `docs/formato-mestres.md`), estilo, lição, aberturas com link, partidas com
   reprodução comentada, mini-quiz, "Treinar no estilo de…" e "Descubra seu estilo".
   Fontes e dados a conferir em `docs/fontes.md`.
10. **Qualidade**: testes (repertório, catálogo, SM-2, filtros, migração, mestres,
    quiz de estilo), Lighthouse (acessibilidade ≥ 95, desempenho ≥ 90), PWA com os
    dados novos no cache, README com prints novos e CHANGELOG.

## Arquivos

| Novo / alterado | Arquivo |
| --- | --- |
| novo | `scripts/build-openings.mjs`, `data/eco/catalog.json` |
| novo | `data/openings/*.json` (44 famílias, substitui as 8 atuais) |
| novo | `data/masters/*.json`, `data/style-quiz.json`, `data/trails.json`, `data/glossary.json` |
| novo | `src/styles/tokens.css`, `src/ui/icons.ts`, `src/ui/glossary.ts`, `src/ui/shortcuts.ts` |
| novo | `src/core/explain.ts` (comentário automático), `src/core/catalog.ts`, `src/core/rating.ts`, `src/core/style.ts`, `src/core/pgn.ts` |
| novo | `src/engine/stockfish.ts`, `public/stockfish/*` (Stockfish 19 lite, GPL-3.0) |
| novo | `src/views/masters.ts`, `src/views/style-quiz.ts`, `src/views/trails.ts`, `src/views/lesson.ts` |
| alterado | `src/core/openings.ts`, `src/core/storage.ts` (v2), `src/core/stats.ts`, `src/core/puzzles.ts` |
| alterado | `src/ui/board.ts`, `src/views/*`, `src/main.ts`, `src/i18n/pt-BR.ts` |
| alterado | `scripts/build-puzzles.mjs` (novos temas), `.github/workflows/*` |
| alterado | `README.md`, `CHANGELOG.md`, `docs/*` |
