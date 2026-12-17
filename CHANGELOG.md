# Histórico de mudanças

O formato segue a ideia do [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Não lançado]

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
