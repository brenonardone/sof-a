# Histórico de mudanças

O formato segue a ideia do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado]

### Sincronização com o GitHub (2.3.0)
- **Nova seção "Sincronização" nos Ajustes**: guarda o progresso num `dados.json` num repositório seu do GitHub,
  numa branch própria (padrão `dados`). Nada se perde ao limpar o navegador ou trocar de aparelho.
- **Automática**: envia ~4 s depois de cada alteração, busca ao abrir o app, ao voltar para ele e quando a internet
  volta, e envia o que estiver pendente ao sair.
- **Segura**: nunca grava na branch que publica o site; ao conectar com dados dos dois lados, pergunta qual manter;
  em conflito, vence a alteração mais recente; a versão substituída vira uma cópia local (as últimas 8, com
  Restaurar); um arquivo inválido no GitHub não altera nada; sem internet, a alteração fica pendente.
- **Token só no aparelho**, numa chave separada: não entra no backup, nas cópias nem no arquivo do GitHub.
- Aviso quando o repositório é público e faixa discreta no Início quando a sincronização falha.
- Testes: 25 unitários do motor e 11 no navegador com a API do GitHub simulada.

### Design: identidade própria
- **Marca nova**: um trecho 3×3 de tabuleiro com a casa central em dourado ("controle o centro"), no topo, no
  favicon e nos ícones do app instalado. Substitui o caractere ♞, que cada sistema desenhava de um jeito.
- **Voz editorial**: títulos de página e textos que ensinam (comentário do lance, regra de ouro, lição do mestre)
  usam uma serifa do sistema, na tradição dos livros de xadrez. Interface, números e lances continuam em sans. Sem
  arquivos de fonte novos.
- **Notação de livro**: as listas de lances (aprender, treinar, armadilhas e partidas) usam duas colunas, com
  número, brancas e pretas. Lances comentados têm um ponto dourado. Componente único em `src/ui/moves.ts`.
- Tabuleiro alinhado ao título no desktop. Aberturas favoritas do mestre viram um índice com o lado à direita, sem
  ícones decorativos. Mais respiro entre o contexto da partida e o tabuleiro.

### Design: identidade visual e design system
- **Design system documentado** em `docs/design-system.md`. Os tokens ganharam escala tipográfica com pesos e
  espaçamento de letras, raios menores (12/8/4px), elevação quase nula (a estrutura vem das bordas), estados de
  hover e pressionado, alturas e pontos de quebra.
- **Menos cartões, mais estrutura**: no Início, os números viram uma faixa única com divisórias. As metas e as
  conquistas viram uma lista, e "Outras formas de treinar" vira uma lista de links. O topo de Mestres segue o mesmo
  padrão. O Progresso usa a mesma faixa de números.
- **Hierarquia de botões**: um botão principal por bloco. Nas listas de aberturas e partidas, as ações ficam
  secundárias e menores, e na tela de Táticas só o treino adaptativo é principal.
- **Menu do topo** com sublinhado no item ativo, no lugar da pílula. Botões, selos e controles deixam o formato de
  pílula; o índice dos Ajustes vira links de texto, e o controle segmentado ganha trilho.
- **Ícones só onde ajudam**: saíram os ícones decorativos dos títulos (19 lugares). O degradê do cartão de
  sequência saiu; o dourado fica só no número.
- Títulos de página menores e mais firmes; números com algarismos tabulares; rótulos de seção em maiúsculas.
- Texto corrigido: o quiz "Descubra seu estilo" tem 15 perguntas (a tela de Mestres ainda dizia 10).

### Desempenho
- O tabuleiro do mini-quiz do mestre só é montado quando o quiz se aproxima da tela. Na página de Mikhail Tal, o
  desempenho no Lighthouse subiu de 86–92 para 94–96.
- A lista de 223 partidas entra em lotes: os primeiros 18 cartões na hora e o resto em seguida, sem travar a tela.
  Cartões fora da tela (partidas, aberturas, mestres) só são desenhados quando aparecem.

### Correções
- Reproduzir partida (Mestres e Partidas): a página não rola mais sozinha a cada lance. A lista de lances tem
  rolagem própria e acompanha o lance atual; o foco do teclado fica no botão usado.

### Conteúdo: integração (fase 5)
- **Busca global** (tecla `/` ou a lupa no topo): aberturas, 455 variantes, 62 mestres, 223 partidas, 44 temas,
  finais, trilhas e glossário. Os dados da busca são carregados só quando ela é aberta.
- **Ligações cruzadas**: a página da abertura mostra "Quem joga esta abertura" (mestres e partidas, com link para a
  lista filtrada `#/partidas?abertura=…`); depois de cada puzzle, um botão leva à mini-aula do tema.
- **4 trilhas novas**: *Intermediário 60 dias*, *Repertório de 1.d4*, *Repertório contra 1.e4 com as pretas* e
  *Táticas por tema* (40 temas, um por dia). O treino aceita a cor pelo link (`?lado=brancas`), e as tarefas de
  trilha podem indicar a cor (`side`).
- O quiz "Descubra seu estilo" agora sugere as trilhas novas.
- **Glossário com 135 termos** (antes 32).
- **Testes de consistência** (`tests/links.test.ts`): ids únicos e ligações entre aberturas, mestres, partidas,
  temas, mini-aulas, finais e trilhas. Qualquer link quebrado derruba o CI.
- Lighthouse CI mede também mestres de outra época, partidas e trilhas. No tablet, o botão de atalhos sai do topo
  para caber a busca (o atalho `?` continua).

### Conteúdo: mestres (fase 4)
- **62 mestres** (antes 30): precursores (Philidor, La Bourdonnais, Staunton, Anderssen), Zukertort, Chigorin,
  Tarrasch, Pillsbury, Rubinstein, Marshall, os hipermodernos Réti e Nimzowitsch, Euwe, Keres, Bronstein,
  Korchnoi, Geller, Stein, Nezhmetdinov, Larsen, Ivanchuk, Shirov, Topalov, as campeãs Chiburdanidze, Xie Jun,
  Ju Wenjun e Kosteniuk, Praggnanandhaa, Erigaisi, Abdusattorov, Firouzja e Giovanni Vescovi.
- Cada mestre com resumo, estilo, pontos fortes, aberturas (com link), lição, mini-quiz, "Treinar no estilo de…"
  e de 3 a 5 partidas comentadas: a página agora mostra também as partidas da coleção, com as vitórias primeiro,
  e leva à lista filtrada (`#/partidas?mestre=…`).
- **223 partidas** na coleção (antes 175), com o grupo novo "Partidas dos mestres".
- **Descubra seu estilo**: 15 perguntas (antes 10), comparação com os 62 mestres e trilha sugerida pelo estilo e
  nível.
- Nova época "Precursores" na lista de mestres. Fatos novos a conferir em `docs/fontes.md`.

### Conteúdo: partidas e finais (fase 3)
- **Seção Partidas**: 175 partidas comentadas (Imortal, Sempre-Viva, Ópera, Partida do Século,
  Kasparov x Topalov, Deep Blue, matches pelo título mundial de 1886 a 2021, jogadoras, brasileiros e a nova
  geração). Cada uma com contexto, por que é famosa, abertura (com link para o repertório), mestres, momentos-chave
  com setas, comentários nos lances críticos, lições e mini-quiz de 3 posições.
- **Adivinhe o lance**: você joga pelo vencedor; 3 pontos pelo lance da partida, 1 por outro lance bom segundo o motor.
- Filtros por mestre, abertura, tema, época, nível e coleção, busca, favoritas e progresso por partida.
- **Finais essenciais**: 9 posições para jogar contra o Stockfish (mates básicos, oposição, regra do quadrado,
  Lucena, Philidor, torre contra peão, bispos de cores opostas, dama contra peão na sétima) e uma trilha de 10 dias.
- "Partidas" no menu do topo; no celular, pela tela Mestres.
- Gerador em `scripts/games-src` (lances do PgnMentor, análise do Stockfish) e testes que jogam todas as partidas.
- Correção: o aviso benigno "ResizeObserver loop" do navegador não mostra mais "erro inesperado".

### Conteúdo: puzzles (fase 2)
- **15.113 puzzles em 44 temas** (antes 4.800 em 18). Temas novos: mate em 4 ou mais, sufocado, árabe,
  Boden, dois bispos, cauda de andorinha, gancho, interferência, desobstrução, raio X, lance
  intermediário, peça presa, lance silencioso, defesa, zugzwang, ataque ao rei, rei exposto, f2/f7,
  abertura, meio-jogo, vantagem decisiva, equalizar e finais de peões, bispos, cavalos e dama.
- **Faixa "mestre"** (rating 2300 ou mais) além de iniciante, intermediário e avançado. Também nos Ajustes
  e na apresentação inicial.
- **Mini-aula** (padrão, regra de ouro, o que procurar e 3 exemplos guiados) para cada tema novo.
- **Puzzles de abertura**: novo modo com táticas de partidas reais de 74 aberturas do repertório, na tela
  de Táticas e na página de cada abertura.
- Arquivos por tema e por nível: a sequência diária, o treino adaptativo e cada tema carregam só o
  necessário. "Revisar erros" procura primeiro nos temas do puzzle errado.
- Gerador (`npm run puzzles`) com balanceamento por tema e nível, deduplicação (cada puzzle em um tema
  só, o mais raro) e validação de todos os lances com o chess.js.

### Conteúdo: aberturas (fase 1)
- **92 famílias e 455 variantes** (antes 44 e 184). Novas: Evans, Três Cavalos, Ponziani, Danês, Centro,
  Bispo, Letão, Stafford, Elefante, Schliemann, Húngara, Berlim, Owen, Nimzowitsch, Hipopótamo, Falkbeer,
  Fried Liver, seis Sicilianas com as pretas (Najdorf, Dragão, Sveshnikov, Taimanov, Kan, Scheveningen),
  seis sistemas anti-Sicilianos (Alapin, Fechada, Rossolimo, Moscou, Smith-Morra, Grand Prix), Fantasia,
  Francesa do Avanço e Austríaco com as brancas, Índia Antiga, Chigorin, Englund, Ragozin, Blumenfeld,
  Semi-Tarrasch, Tango, Veresov, Stonewall, Staunton, Barry, Polonesa, Grob, From e Inglesas com as pretas.
- Campos novos em todas as famílias: **estrutura de peões** e **plano do adversário**, mostrados na tela
  da abertura (o formato continua compatível; os campos são opcionais).
- 52 armadilhas em 49 famílias (antes 15). Todas conferidas com o Stockfish: terminam em mate ou com
  vantagem de pelo menos +2 para quem aplica a armadilha.
- Cada variante nova foi conferida com o Stockfish: nenhuma termina em posição ruim para o lado do repertório
  (exceto gambitos duvidosos, que são avisados no texto). Linhas curtas foram completadas com a linha
  principal do motor.


## [2.2.0] - 2026-12-17

### Repositório (fase 6)
- CI completo em pull requests: lint e tipos, validação dos dados, testes com cobertura mínima, build,
  orçamento de tamanho, e2e com axe (Playwright) e Lighthouse CI.
- Releases automáticos: a tag `vX.Y.Z` testa, gera o build e publica o release com as notas do CHANGELOG.
- Dependabot (npm semanal, GitHub Actions mensal), CODEOWNERS, modelos de issue (erro, ideia, conteúdo)
  e de pull request, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md` e `SECURITY.md`.
- README com selos, prints novos, roadmap e seção de versões; créditos das ferramentas de desenvolvimento.
- Zod passou a ser dependência só de desenvolvimento (o app não usa mais).
- Botões quebram linha em telas estreitas ou com fonte grande (antes alguns estouravam a largura em 360 px).
- "Pular" na apresentação inicial salva na hora (antes, recarregar logo depois podia mostrá-la de novo).

### Desempenho e qualidade (fase 5)
- Carregamento inicial menor: o Zod saiu do app e deu lugar a um validador mínimo com a mesma interface
  (JS inicial de 24,6 para 17,3 kB gzip). O Zod continua nos testes.
- Lista de Aberturas sem travar: só monta as aberturas já começadas, aos poucos (bloqueio de 1 s → 130 ms).
- Abrir uma abertura ficou até 3 vezes mais rápido (variantes reaproveitam o começo comum).
- Catálogo ECO baixado como JSON e só depois da tela pronta; sequência diária carrega só os temas sorteados.
- Sem deslocamento de layout ao trocar de tela (CLS 0).
- Tabuleiro do quiz dos mestres maior em celulares pequenos.
- CI com Lighthouse (acessibilidade 100, desempenho ≥ 90, CLS ≤ 0,1), e2e e axe, e orçamento de tamanho
  (`npm run size`). Medições em `docs/desempenho.md`.
- Testes automáticos de responsividade em 360, 768 e 1280 px (sem rolagem horizontal, tabuleiro quadrado
  e com casas de pelo menos 36 px).

### PWA e offline (fase 4)
- Teste automático que corta a internet e confere aberturas, puzzles, sequência diária, mestres, trilhas e progresso.
- Ajustes → Uso offline: botão para baixar o Stockfish e analisar posições sem internet.
- Aviso de nova versão que não interrompe o treino; o app confere atualizações a cada hora e,
  depois de atualizar, avisa "Sofía atualizado para a versão X".
- Aviso quando a internet cai ou volta.
- Manifest mais completo: atalhos no ícone (Sequência diária, Revisar aberturas, Aberturas, Progresso),
  prints para a janela de instalação no computador e no Android, ícone SVG e `id`/`scope` explícitos.
- Versão e data de publicação em Ajustes → Sobre.

### Experiência (fase 3)
- Apresentação no primeiro acesso: nível, objetivo (aberturas, táticas ou tudo) e meta diária. Pode ser pulada.
- Início: próximo passo recomendado com o motivo (revisões pendentes, erros, sequência diária, ponto fraco),
  "Continuar de onde parei" com o nome da abertura, meta do dia e meta da semana com barra de progresso.
- Conquistas simples (10), ligadas a hábitos de estudo, com aviso discreto ao desbloquear.
- Ajustes em seções (Aparência, Tabuleiro, Som, Acessibilidade, Estudo, Dados, Sobre), com busca.
- Sons opcionais (lance, captura, xeque, acerto, erro), desligados por padrão, com volume e "Testar som".
- "Sobre" mostra a versão, a data de publicação e os créditos/licenças.
- Esqueletos de carregamento nas telas e nos puzzles; tela "Página não encontrada" para endereços errados.
- Apagar uma linha importada pede confirmação e pode ser desfeito.
- Cores fixas do CSS trocadas por tokens (`tokens.css`); destaque de casa agora em dourado, não em azul.
- Testes automáticos de acessibilidade (axe) em 10 telas, nos temas claro, escuro e alto contraste.

### Robustez (fase 2)
- Validação com Zod do progresso salvo e importado: itens inválidos são descartados um a um, sem perder o resto.
- Migração em cadeia do formato do progresso (v1 → v2 → v3), testada.
- Formato v3: ajustes de som e volume, meta semanal, apresentação inicial e conquistas.
- Importar progresso mostra quantos itens inválidos serão ignorados.
- PGN importado: limite de tamanho e mensagens claras (vazio, posição especial, lance ilegal com o número do lance).
- Todos os dados de `data/` validados por schema nos testes (formato, ids únicos e links internos).
- Cobertura de testes em `src/core` medida (`npm run test:coverage`): 92% das instruções, com mínimo exigido.
- Testes de ponta a ponta com Playwright (`npm run e2e`): treinar abertura, resolver puzzle, sequência diária,
  exportar/importar e tela de erro, no computador e no celular.
- TypeScript e ESLint mais rígidos (`noImplicitReturns`, `noImplicitOverride`, sem `any`, `eqeqeq`).

### Corrigido (auditoria, fase 1)
- O progresso salvo não é mais apagado quando está ilegível: uma cópia é guardada e o app avisa.
- Armazenamento cheio ou bloqueado agora gera um aviso (antes o progresso se perdia em silêncio).
- Importar progresso pede confirmação, mostra o resumo do arquivo, faz cópia de segurança e permite desfazer.
- Apagar o progresso usa um diálogo acessível e também pode ser desfeito.
- Tela "Algo deu errado" quando uma tela não carrega, com Recarregar e Voltar ao início.
- Puzzles que não carregam mostram o erro e o botão Tentar de novo.
- Trocar de tela rápido não desenha mais a tela anterior por cima.
- Plurais corretos ("1 posição", "3 posições") no lugar de "posição(ões)".
- Sequência diária e Revisar erros carregam os temas em paralelo (mais rápido).
- Auditoria completa em `docs/AUDITORIA.md`; decisões em `docs/decisoes.md`.

## [2.1.0] - 2026-12-16

### Visual
- Nova paleta "calma e natural": fundo branco egípcio (#F4EFE6), cartões marfim, texto grafite esverdeado
  e verde musgo (#5B6B3A) como cor principal; tema escuro com musgo claro (#9DB06A).
- Dourado areia só para conquistas (sequência de dias) e na "regra de ouro".
- Tabuleiros novos: **Musgo** (padrão), **Areia** e **Grafite**. Ajustes antigos são convertidos;
  quem usava o tabuleiro de alto contraste passa a usar o modo alto contraste.
- Cartões com borda em areia, ícones do app em musgo.
- Tons de verde folha, terracota e dourado escurecidos só no texto, para manter contraste AA.

### Correções
- Lances digitados: mensagem de erro visível e aviso quando duas peças podem ir para a mesma casa (ex.: T5a4 ou T1a4).

## [2.0.0] - 2026-12-16

### Correções
- Sem rolagem horizontal nas telas de Táticas e Progresso (grades com `minmax`, testado em 360, 768 e 1280 px).
- Títulos não mostram mais contorno ao trocar de tela; o foco aparece só na navegação por teclado (`:focus-visible`).
- "Acertos —" virou "0%" com uma frase de incentivo; estados vazios têm botão de ação.
- Cartões da mesma linha com a mesma altura e botões alinhados na base.

### Aberturas
- Biblioteca de **6 para 44 famílias** e **184 variantes** (1.e4, 1.d4 e flanco), com ECO, lado,
  nível, ideia central, plano de jogo e erros comuns.
- Catálogo de nomes ECO do [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0).
- `scripts/build-openings.mjs` valida todas as linhas com chess.js e **falha o build** se houver lance ilegal.
- Comentário com o porquê de cada lance, setas e casas destacadas no tabuleiro.
- Armadilhas famosas com o botão *Ver armadilha*.
- Treino: explica por que o lance falha, mostra o certo e dá uma dica conceitual; aceita transposições do repertório.
- Dicas progressivas (peça → casa → resposta).
- Busca, filtros, favoritos, *Continuar de onde parei*, modos de treino (linha, todas, relâmpago, cor) e importar PGN.
- Textos com a notação em português (C, B, T, D, R).

### Táticas
- 6 temas novos (sacrifício, remoção do defensor, mate de Anastasia, promoção, final de torres, xeque descoberto): 18 temas.
- *Aprenda o padrão*: mini-aula com regra de ouro e 3 exemplos guiados.
- Rating adaptativo, timer opcional, explicação do tema e replay do lance vencedor.

### Grandes Mestres (novo)
- 30 mestres com estilo, características, aberturas favoritas, lição, partidas comentadas, mini-quiz
  e *Treinar no estilo de…*.
- Quiz *Descubra seu estilo* (10 perguntas).
- PGNs validados com chess.js nos testes; fatos a conferir em `docs/fontes.md`.

### Prático
- Trilhas *Iniciante 30 dias* e *Repertório de 1.e4* com meta diária (5, 10 ou 20 min).
- *Analisar posição* com Stockfish 19 (WebAssembly), carregado só quando usado.
- Glossário acessível de qualquer tela; atalhos de teclado (`←` `→`, `Espaço`, `F`, `A`, `N`, `G`, `?`).

### Progresso
- Heatmap de dias estudados, evolução semanal, acertos por tema e por abertura.
- *Pontos fracos* com *Treinar agora*.
- Exportar/importar com versão do formato (arquivos da versão 1 são convertidos).

### Visual
- Redesign calmo e minimalista: neutros com um destaque verde-azulado, Inter/system-ui, ícones Lucide.
- Navegação fina no topo (desktop) e barra inferior com ícones (celular).
- Tema claro, escuro ou automático com tokens de design em `src/styles/tokens.css`.
- Três temas de tabuleiro, tamanho de fonte e *reduzir animações*.

### Qualidade
- 174 testes unitários. Lighthouse: Acessibilidade 100, Desempenho 95–96.
- Aviso de *nova versão disponível* no PWA; dados novos incluídos no cache offline.

## [1.0.0] - 2026-12-16

### Adicionado
- Primeira versão: aberturas (Aprender e Treinar com repetição espaçada), cerca de 5.000 puzzles
  do Lichess em 12 temas, progresso com gráficos, PWA offline e acessibilidade (teclado,
  digitação de lances, leitores de tela, alto contraste).
- Deploy automático no GitHub Pages, CI e atualização semanal dos puzzles.
