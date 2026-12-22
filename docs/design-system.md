# Design system do Sofía

O Sofía é uma ferramenta de estudo: a pessoa passa a maior parte do tempo olhando o tabuleiro e lendo explicações.
A interface existe para sair do caminho. Daí as regras abaixo: estrutura por bordas e divisórias, uma única cor de
ação, tipografia com hierarquia clara e nada de decoração sem função.

Todos os valores ficam em [`src/styles/tokens.css`](../src/styles/tokens.css). Os componentes em
[`src/styles/main.css`](../src/styles/main.css) só usam esses tokens.

## Identidade

- **Paleta "calma e natural"**: branco egípcio (`--bg`), marfim (`--surface`), grafite esverdeado (`--text`) e
  verde musgo (`--accent`). O musgo é a cor de ação: botões principais, links e item ativo do menu. Use-o pouco.
- **Dourado areia** (`--gold`, `--gold-ink`) só para conquistas: sequência de dias, conquistas e a "regra de ouro".
- **Semânticas**: acerto `--ok`, erro `--bad`, alerta `--warn`. Cada uma tem a versão de preenchimento (`-fill`) e
  a de fundo suave (`-soft`). Texto sempre na versão sem sufixo, que passa em contraste AA.
- **Tabuleiro**: três opções (musgo, areia, grafite), mais o alto contraste e o modo para daltonismo.

## Marca

Um trecho 3×3 de tabuleiro, musgo e marfim, com a casa central em dourado. Remete ao primeiro princípio que o app
ensina ("controle o centro") e ao destaque dourado do lance estudado no tabuleiro. O mesmo desenho é usado no topo
(SVG embutido), no favicon e nos ícones do app instalado (`public/icons`).

## Tipografia

Duas vozes, com papéis separados:

- **Interface (Inter, ou a sans do sistema)**: menus, botões, rótulos, números e lances. É a voz do instrumento.
- **Editorial (`--font-display`, serifa do sistema)**: título da página e os textos que ensinam (comentário do lance,
  regra de ouro, lição do mestre). Segue a tradição dos livros de xadrez anotados e separa "o que fazer" de "por
  quê". Não baixa nenhum arquivo: usa Iowan/Charter no Apple, Cambria no Windows e Noto Serif no Android.

| Uso | Token | Peso |
|---|---|---|
| Título da página (h1) | `--fs-2xl` (26px) | 600 |
| Título de seção (h2) | `--fs-xl` (20px); dentro de cartão, `--fs-lg` | 600 |
| Rótulo de seção (`.section-title`) | `--fs-xs`, maiúsculas, `--tracking-label` | 600, cor `--muted` |
| Corpo | `--fs-md` (16px) | 400 |
| Apoio, botões | `--fs-sm` (14px) | 400 / 600 |
| Selos, rótulos de número | `--fs-xs` (13px) | 500 |
| Números de destaque (`.metric dd`) | `--fs-2xl`, algarismos tabulares (`.num`) | 600 |

## Espaço, forma e elevação

- **Espaçamento** em múltiplos de 4px: `--s-1` (4) a `--s-8` (64). O respiro padrão entre blocos é `--s-5` (24).
- **Raios**: `--radius` 12px para superfícies, `--radius-sm` 8px para botões e campos, `--radius-xs` 4px para
  selos. Pílula (`--radius-pill`) só em barras de progresso e avatares.
- **Elevação**: a estrutura vem da borda (`--border`). Sombra quase nula (`--shadow`); `--shadow-hover` só no hover
  de cartões clicáveis; `--shadow-dialog` em diálogos.
- **Alturas**: `--tap` / `--control-h` 44px (alvo de toque mínimo), `--header-h` 56px. Largura de leitura
  `--measure` 62ch, conteúdo `--content` 1120px.
- **Pontos de quebra**: 480px (celular grande), 760px (sai a barra inferior), 900px (treino em duas colunas),
  1024px (desktop: itens extras no menu e atalhos).

## Estados

- **Hover**: `--hover` (véu de 4,5%) em linhas, ícones e botões discretos; borda `--border-strong` em cartões.
- **Pressionado**: `--pressed`; botões descem 1px.
- **Foco**: anel `--focus` só com teclado (`:focus-visible`).
- **Movimento**: `--dur-fast` 120ms e `--dur` 180ms, curva `--ease`. Tudo respeita "reduzir animações".

## Componentes de estrutura

Nem tudo é cartão. Escolha pelo tipo de informação:

| Informação | Componente |
|---|---|
| 2 a 4 números lado a lado | `.metrics` (faixa única com divisórias) com `.metric` |
| Linhas de estado (metas, conquistas) | `.rows` com `.row`, `.row-main` e `.row-side` |
| Navegação secundária (título + apoio + seta) | `.link-list` |
| Itens comparáveis com ações (aberturas, partidas, mestres) | `.grid` com `.card` |
| Conteúdo que pode ficar recolhido | `.disclosure` |
| Escolha única curta | `.segmented` |
| Dados tabulares | `table.data` |
| Lances de uma partida ou linha | `.move-list` com `moveItem()` (`src/ui/moves.ts`): notação de livro em duas colunas |
| Aberturas de um mestre | `.op-rows` (índice com o lado à direita) |

### Notação de lances

Como nos livros e nos sites de xadrez: número à esquerda, lance das brancas e lance das pretas na mesma linha. O
lance atual fica em musgo claro; lances com comentário ficam em negrito, com um ponto dourado (a "nota" do livro).
Para leitores de tela, o lance das pretas é lido com o número ("1... e5").

## Botões

- **Principal** (`.btn`): uma ação por tela ou por bloco. Ex.: "Continuar treino", "Próximo lance".
- **Secundário** (`.btn-ghost`): ações de lista (Aprender, Treinar, Estudar) e alternativas.
- **Discreto** (`.btn-quiet`): ações terciárias ("Ver solução", "Importar PGN").
- **Destrutivo** (`.btn-danger`): sempre com confirmação.
- Tamanhos: `.btn-sm` em listas, `.btn-lg` só no próximo passo do Início.

## Ícones

Lucide, traço 1.75. Ícone só quando ajuda a reconhecer a ação (botões, menu, setas de navegação). Títulos não levam
ícone, e emojis não são usados como ícones.
