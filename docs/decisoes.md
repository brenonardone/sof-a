# Decisões

Registro das escolhas feitas durante o desenvolvimento quando havia mais de um caminho.
Em caso de dúvida, foi escolhida a opção mais segura para quem usa o app.

## Robustez (dezembro de 2026)

- **Dados ilegíveis não são apagados.** Se o progresso salvo não puder ser lido, ele é copiado para
  `sofia:corrompido` antes de o app recomeçar. Motivo: nunca perder dados do usuário.
- **Cópia de segurança única.** Antes de importar ou apagar, o progresso atual vai para `sofia:backup`
  (uma cópia só, a mais recente). Motivo: permitir desfazer sem encher o armazenamento.
- **Armazenamento cheio:** o app continua funcionando em memória e avisa uma única vez, sugerindo exportar.
  Não tentamos apagar nada para liberar espaço.
- **Erros inesperados** mostram um aviso discreto, e não a tela de erro, para não interromper um treino
  por causa de um erro pequeno. A tela "Algo deu errado" fica para quando uma tela inteira não abre.
- **Zod (`zod/mini`) só para o que vem de fora** (progresso salvo/importado e PGN). A versão "mini"
  pesa pouco no carregamento inicial. Os dados de `data/` são validados com o Zod completo nos testes,
  que rodam no CI e no deploy: o app não paga esse custo em tempo de execução.
- **Validação item a item.** Um item inválido no progresso (por exemplo, um cartão com data errada)
  é descartado e contado; o resto é mantido. Na importação, a pessoa vê quantos itens serão ignorados
  antes de confirmar.
- **Formato do progresso v3.** Novos campos: sons, volume, meta semanal, perfil da apresentação inicial
  e conquistas. Quem já tinha atividade é migrado com a apresentação marcada como feita.
- **Cobertura mínima em `src/core`:** 85% das instruções e linhas, 80% das funções e 75% dos ramos.
  O `npm run test:coverage` falha abaixo disso.
- **E2E contra o build de produção** (`vite preview`), com service worker bloqueado para cada teste
  começar limpo. O tabuleiro expõe `data-fen` para os testes saberem a posição.

## Fase 3 — Experiência

- **Apresentação em uma única tela** (três perguntas), não em três passos. Motivo: é mais rápida e
  fecha com Esc ou "Pular" sem perder nada; pular também conta como feita, para não insistir.
- **Sons sintetizados (Web Audio)**, sem arquivos de áudio. Motivo: nada a mais para baixar, funcionam
  offline e são desligados por padrão (o som não deve surpreender ninguém).
- **Conquistas sem pontos, ranking nem "vidas".** São 10, todas ligadas a hábitos de estudo. O registro
  roda depois da primeira tela; o que já tinha sido alcançado antes da atualização entra sem aviso,
  para não disparar uma chuva de mensagens.
- **Meta semanal conta dias de segunda a domingo** (o mesmo cálculo do gráfico semanal).
- **Próxima ação recomendada**, em ordem: revisões de abertura → erros de puzzle → sequência diária →
  ponto fraco → continuar → explorar trilhas. Revisar no dia certo é o que mais rende na repetição espaçada.
- **Endereço desconhecido** agora mostra "Página não encontrada" (antes abria o Início em silêncio).
- **Tokens:** sobraram poucos tamanhos fixos em px (logo, avatar grande, rótulo do mapa de calor),
  que são do próprio componente e não do tema.
- **axe no celular só no tema claro**; os quatro temas são verificados no computador. Motivo: as cores
  são as mesmas nos dois tamanhos, e assim o CI fica mais rápido.

## Fase 4 — PWA e offline

- **Stockfish fora do pré-cache** (continua): são cerca de 2 MB que nem todo mundo usa. Ele vai para o
  cache no primeiro uso, ou antes, pelo botão em Ajustes → Uso offline. Motivo: não pesar a instalação.
- **Prints da janela de instalação fora do pré-cache**: só o navegador os usa, na hora de instalar.
- **Atualização só quando a pessoa pedir.** O aviso fica até ela tocar em "Atualizar"; nunca recarregamos
  no meio de um treino.
- **Verificação de versão a cada hora**, e só com internet.

## Fase 5 — Desempenho

- **Validador próprio em vez do Zod no app** (`src/core/guard.ts`). O Zod (mesmo o "mini") dobrava o JS
  inicial. O validador tem a mesma interface, então `schema.ts` e `storage.ts` não mudaram; um teste
  compara os dois em várias entradas. Se algum dia faltar algo, dá para voltar ao Zod trocando um import.
- **Lighthouse CI: desempenho falha abaixo de 90**, não de 95. As máquinas do GitHub Actions variam muito
  de uma execução para outra; 95 geraria falhas falsas. A meta de 95 é medida e registrada em
  `docs/desempenho.md`. Acessibilidade continua exigindo 100.
- **Contadores da lista de aberturas** só para aberturas já começadas. As outras mostram
  "ainda não iniciada" em vez de "0/N posições": o número total custava montar a árvore inteira.
- **Sequência diária abaixo de 95** por enquanto (94); será resolvida com a divisão dos puzzles por
  faixa de rating, prevista na fase de conteúdo.
- **Orçamento de 32 kB gzip** para o carregamento inicial (hoje 27,7 kB), conferido no CI.

## Fase 6 — Repositório

- **Versão 2.2.0** no `package.json` e no CHANGELOG, mas **sem criar a tag**: o release deve sair do
  `main`, depois que estas mudanças forem publicadas lá. Criar a tag `v2.2.0` no `main` dispara o
  workflow `release.yml`.
- **Releases pela CLI `gh`** (já instalada nos runners do GitHub), sem ação de terceiros.
- **Dependabot sem atualizar o Playwright em versões minor:** a versão precisa bater com a do navegador
  usado nos testes; essa atualização é manual.
- **Código de Conduta adaptado** (e não a tradução literal) do Contributor Covenant 2.1, com crédito.
  Os relatos vão pelo GitHub (denúncia ou relato privado), sem expor e-mail pessoal.
- **CODEOWNERS** aponta para o dono do repositório.

## Conteúdo — Fase 1 (aberturas)

- **Fonte dos lances:** teoria conhecida, escrita para o Sofía, e completada pela linha principal do
  Stockfish 16 quando a variante tinha menos de 14 meios-lances. Nomes e ECO conferidos no catálogo
  CC0 `lichess-org/chess-openings`. Nenhum lance veio de livro ou base com direitos autorais.
- **Conferência com o motor:** cada variante termina com avaliação de pelo menos −0,9 para o lado do
  repertório (profundidade 16). Gambitos duvidosos pedidos para iniciantes (Letão, Stafford, Elefante,
  Englund, Grob, From) e defesas um pouco passivas (Índia Antiga, Hipopótamo, Dragão, Schliemann, Tango,
  Budapeste, Owen) têm tolerância maior, de −1,2 a −2,5. Isso está dito na ideia de cada uma.
- **Armadilhas só quando comprovadas.** Uma armadilha entra se terminar em mate ou com +2 para quem a
  aplica. As famosas foram escritas à mão; outras 18 foram achadas por busca automática: um lance que
  parece bom para um motor raso (profundidade 4) mas perde para uma resposta concreta (profundidade 18).
  O texto dessas é mais simples e diz qual é o erro e a resposta. **43 famílias ficaram sem armadilha**
  porque nenhuma candidata passou nesse critério; preferimos não inventar.
- **"Linhas anti-motor"** foram entendidas como sistemas surpresa pouco teóricos (Jobava, Barry,
  Hipopótamo, Grob, Polonesa, Tango), porque o pedido não tinha uma definição precisa.
- **Sicilianas em famílias próprias** além da família "Siciliana" antiga, que continua como resumo com
  uma linha de cada sistema.

## Conteúdo — Fase 2 (puzzles)

- **Temas do Lichess, sem inventar.** "Mate da dama e do bispo", "bloqueio" e "sacrifício de qualidade"
  não existem como tema na base do Lichess; não entraram. No lugar, há outros temas reais da base
  (cauda de andorinha, gancho, dois bispos, interferência, desobstrução, rei exposto, f2/f7).
  "Desvio de linha" virou **interferência**, o nome do tema no Lichess.
- **Mate em 4 ou mais** junta os temas `mateIn4` e `mateIn5`; **promoção** inclui subpromoção; **final de
  dama** inclui dama e torre.
- **Faixa mestre a partir de 2300** de rating de puzzle. Alguns temas quase não têm puzzles de bom nível
  nessa faixa (ex.: mate sufocado e equalizar: 0); o botão do nível só aparece quando há puzzles.
- **Filtro de qualidade um pouco mais largo** (popularidade ≥ 80 e ≥ 200 jogadas, antes 85 e 300) para
  chegar a 15 mil puzzles bons sem repetir.
- **Deduplicação:** cada puzzle fica em um tema só, o mais raro da lista dele. A lista completa de temas
  do puzzle continua no arquivo e vale para as estatísticas.
- **Erros antigos:** puzzles errados antes da troca de base podem não existir mais; a revisão mostra os
  que ainda existem. O progresso salvo não muda.
- **Uso offline:** o pré-cache do app passou de cerca de 1,5 MB para 3,5 MB, para que todos os puzzles
  funcionem sem internet. O carregamento inicial não mudou (continua no orçamento de 32 kB gzip).
- **Puzzles de abertura** vêm do campo `OpeningTags` do Lichess, ligado ao campo `catalog` de cada
  abertura. 18 aberturas ficaram sem puzzles porque a base não marca partidas com o nome delas.

## Conteúdo — Fase 3 (partidas e finais)

- **Fonte dos lances**: o PgnMentor, pelo espelho público [rozim/ChessData](https://github.com/rozim/ChessData).
  Nenhum lance foi digitado de memória: as partidas famosas foram localizadas pelo cabeçalho (jogadores, ano,
  evento, rodada) e os lances vêm do arquivo. Lances de partidas são fatos; as partidas antigas são de domínio
  público; as recentes (até 2022) foram incluídas só com os lances e o cabeçalho, com comentários próprios.
- **175 partidas** (meta: 150): 91 escolhidas à mão, 50 dos matches e torneios pelo título mundial (uma vitória
  por evento, de 50 a 120 meios-lances, a mais tardia), 13 de jogadoras, 10 de brasileiros e 11 da nova geração
  (vitórias em ritmo clássico contra os adversários de maior rating no arquivo). Eventos rápidos, blitz e online
  foram excluídos por nome do evento.
- **Só partidas decisivas**: o "Adivinhe o lance" joga pelo vencedor.
- **Ding x Nepomniachtchi 2023** e **Gukesh x Ding 2024** não estão na base (ela vai até 2022): ficaram de fora.
  Giovanni Vescovi, Rafael Leitão e Alexandr Fier entraram; Supi e Mekhitarian não tiveram vitória clássica que
  passasse nos filtros, e Ju Wenjun entrou pela coleção de jogadoras. Vera Menchik entrou com partidas contra
  adversários de menor projeção (são as vitórias dela no arquivo, de Barcelona 1929).
- **Comentários**: escritos à mão (58) nos lances-chave de 24 partidas famosas (cada lance citado é conferido contra o
  PGN pelo gerador). Nas demais, comentários automáticos nos momentos críticos, a partir do Stockfish
  (profundidade 13, 3 linhas): erros que mudam a avaliação em 1,5 peão ou mais (com o melhor lance e setas) e
  lances únicos do vencedor (o melhor por 1,2 peão ou mais), com uma explicação curta do tipo de lance
  (xeque, captura, sacrifício, ataque duplo, promoção). Não é comentário de mestre: é a leitura do motor.
- **Contexto e lições**: escritos à mão para as 91 famosas, só com fatos amplamente conhecidos; tudo vai para
  `docs/fontes.md` como "a conferir". Nas automáticas, o contexto usa só o cabeçalho do PGN, e as lições vêm
  do erro decisivo e do lance único da partida.
- **Tema** das automáticas: pela fase em que a partida se decidiu (pouco material = final), pelo lance decisivo
  (sacrifício, xeque) ou "posicional". **Nível**: até 80 meios-lances, intermediário; acima, avançado.
- **Abertura**: pela posição (não pela ordem dos lances), a mais profunda que aparece numa linha do repertório
  (pelo menos 6 meios-lances), para ligar a partida à família do app; o nome ECO vem do catálogo do Lichess.
- **Época** "pós-guerra (1946–1990)" em vez de "escola soviética", porque inclui Fischer, Larsen e outros.
- **Carregamento**: `data/games/index.json` (resumo) vai junto com a tela; cada partida é um arquivo carregado
  sob demanda. Tudo entra no precache do PWA para funcionar offline (+1,2 MB).
- **Progresso**: `games.favorites`, `games.progress` (vista, acertos no quiz, melhor % no "Adivinhe o lance") e
  `endgames` (finais concluídos). Campos novos com valor padrão: o progresso salvo antes continua válido sem
  migração (a versão do formato segue 3).
- **Finais essenciais**: 9 posições (mate com dama, mate com torre, oposição, regra do quadrado, Lucena, Philidor,
  torre contra peão, bispos de cores opostas, dama contra peão na sétima). Cada posição foi conferida com o
  Stockfish (as de vitória estão ganhas, as de defesa empatadas). O adversário é o Stockfish do app, baixado na
  primeira vez. Também virou uma trilha de 10 dias, com tipos de tarefa novos (`endgame` e `game`).
- **Navegação**: "Partidas" aparece no menu do topo (computador). No celular, a barra de baixo continua com 5
  itens; a entrada fica na tela Mestres (cartões "Partidas comentadas" e "Finais essenciais").
- O aviso "ResizeObserver loop" do navegador deixou de disparar o aviso de erro inesperado (é benigno); o
  tabuleiro agora redesenha no quadro seguinte.

## Conteúdo — Fase 4 (mestres)

- **32 mestres novos (62 no total)**: precursores (Philidor, La Bourdonnais, Staunton, Anderssen), clássicos
  (Zukertort, Chigorin, Tarrasch, Pillsbury, Rubinstein, Marshall), hipermodernos (Réti, Nimzowitsch), Euwe, a
  escola soviética (Keres, Bronstein, Korchnoi, Geller, Stein, Nezhmetdinov) e Larsen, a era atual (Ivanchuk,
  Shirov, Topalov), campeãs mundiais (Chiburdanidze, Xie Jun, Ju Wenjun, Kosteniuk), a nova geração
  (Praggnanandhaa, Erigaisi, Abdusattorov, Firouzja) e Giovanni Vescovi. Nova época na lista: "Precursores".
- **Textos**: próprios, curtos e só com fatos amplamente conhecidos. Cada data, título e fato citado está no campo
  `verify` e em `docs/fontes.md` (seção gerada a partir dos JSON). Quando não há registro claro das aberturas
  preferidas, elas aparecem como "sugestões no estilo" (`openingsNote: "estilo"`), não como favoritas.
- **Fotos**: nenhuma. Sem conferir a licença de cada imagem, todos continuam com o avatar de iniciais.
- **Partidas**: cada mestre tem de 3 a 5 partidas comentadas, somando as da própria página e as da coleção
  (`data/games`). Para quem tinha menos de 3, o gerador (`scripts/games-src/extract2.py`) escolheu vitórias em
  ritmo clássico contra os adversários mais fortes (rating; sem rating, o adversário com mais partidas na base).
  Essas partidas entram na coleção no grupo novo `mestres` ("Partidas dos mestres") ou no grupo já existente
  (mulheres, brasileiros, nova geração). Os comentários são os automáticos do Stockfish, como nas outras.
- **Exceções**: Luís Paulo Supi não tem vitória em ritmo clássico na base (só partidas online), por isso continua
  sem partidas. Arjun Erigaisi ficou com 2 (a base vai até 2022) e Krikor Mekhitarian também (as outras vitórias dele na
  base são online ou de desempate rápido). As partidas de Philidor são registros do
  século XVIII (Londres, 1783–1794), sem confirmação do ritmo e das condições: estão em `docs/fontes.md`.
- **Apelidos nos PGN**: o gerador liga a partida ao mestre pelo sobrenome; para os sobrenomes que aparecem dentro
  de outros (Stein em Steinitz e Bronstein, Tal, Réti, Jun em Wenjun) a ligação usa o nome completo.
- **Quiz "Descubra seu estilo"**: de 10 para 15 perguntas (centro fechado, troca de damas, partida preferida,
  escolha de aberturas, combinação incerta). O resultado compara o perfil com os 62 mestres e sugere uma trilha
  pelo estilo e nível (na fase 5, com as trilhas novas): iniciante → "Iniciante 30 dias"; tático → "Táticas por
  tema"; posicional → "Repertório de 1.d4"; prático → "Finais essenciais"; dinâmico ou universal → "Intermediário
  60 dias".

## Conteúdo — Fase 5 (integração)

- **Busca global**: índice próprio, sem biblioteca (`src/core/search.ts`). Pontua o título (igual, começa com,
  palavra que começa com, contém) e exige que todas as palavras apareçam em algum campo. As variantes ficam abaixo
  da abertura de mesmo nome, porque são muitas. O índice é montado na primeira busca, com import dinâmico: o
  carregamento inicial não cresce (29,2 kB gzip).
- **Atalho `/`** (como em muitos sites). `Ctrl+K` ficou de fora porque os atalhos do app ignoram teclas com Ctrl,
  para não brigar com o navegador.
- **Ligações**: "Quem joga esta abertura" é carregado à parte na tela Aprender (abertura própria importada não tem
  esse bloco). Os filtros `?mestre=` e `?abertura=` na lista de partidas vêm dos links das outras telas.
- **Trilhas novas**: o Repertório de 1.d4 treina as brancas contra defesas cujo arquivo é das pretas; por isso as
  tarefas `train` ganharam o campo opcional `side`, que vira `?lado=brancas` no link. É um campo a mais no formato
  existente (as trilhas antigas não mudam).
- **Glossário**: 103 termos novos, com definições próprias e curtas (regras, estratégia, táticas, finais e títulos).
- **Tablet (768–1023 px)**: o botão de atalhos de teclado sai do topo para caber a busca; os atalhos continuam
  pela tecla `?`.

## Design profissional (identidade visual)

- **Paleta mantida**: a identidade "calma e natural" (branco egípcio + verde musgo) já era própria do produto. O
  trabalho foi de acabamento: hierarquia, estrutura e consistência, não de trocar cores.
- **Cartão só para itens comparáveis com ações** (aberturas, partidas, mestres, modos de treino). Números, metas e
  navegação secundária usam faixa, linhas e lista de links. Regras em `docs/design-system.md`.
- **Mesmos ids e rótulos**: a reestruturação do Início manteve os ids (`goal-h`, `week-h`, `ach-h`) e os nomes
  acessíveis das barras de progresso, para não quebrar leitores de tela nem testes.
- **Celular**: na faixa de 3 números do Início, a frase de apoio de "Acertos" fica escondida abaixo de 480px (o
  número continua); a mesma frase aparece no Progresso.
- **Teste de acessibilidade**: o axe agora rola a página até o fim (para montar o que é carregado sob demanda) e
  volta ao topo antes de analisar. Analisar com a página rolada gerava falsos "alvo pequeno" sob o cabeçalho fixo.
- **Lighthouse local**: medições desta máquina variaram de 86 a 92 na mesma tela, antes e depois das mudanças. A
  comparação foi feita sempre com a versão anterior medida nas mesmas condições.

## Identidade própria (segunda rodada de design)

- **Pesquisa de referências**: o Mobbin e o Refero não são acessíveis deste ambiente (rede restrita), então as
  referências foram os padrões conhecidos de produtos de estudo de xadrez (Lichess, Chessable, livros anotados) e
  de ferramentas de produtividade. O padrão adotado com mais impacto é a notação em duas colunas.
- **Serifa só do sistema**: uma fonte web própria pesaria no carregamento e no modo offline. A pilha
  `--font-display` dá uma serifa de boa qualidade em cada plataforma, e a diferença entre elas é aceitável para
  títulos e comentários.
- **Ícones do app** foram regenerados a partir do SVG da marca. Quem já instalou o app pode continuar vendo o ícone
  antigo até reinstalar (limitação dos sistemas).

## Sincronização com o GitHub

- **Sem backend**: o app fala direto com a API REST do GitHub (`contents/dados.json`), que aceita chamadas do
  navegador. O token fine-grained é a única credencial, com acesso a um repositório só e "Contents: Read and write".
- **Branch própria**: gravar na branch padrão dispararia o deploy do site a cada lance. Por isso ela é recusada, e a
  branch de dados é criada a partir da padrão. O workflow de deploy só roda em `main`; o de CI ignora `main` mas
  roda em outras branches: numa branch `dados` dentro do próprio repositório do app, o CI rodaria a cada envio.
  Por isso o README recomenda um repositório separado e privado só para os dados.
- **Conflito**: "a alteração mais recente vence" (por `atualizadoEm`), sem mesclar campo a campo. Mesclar progresso
  (cartões de revisão, rating) pode criar estados que nenhum aparelho viu. A versão perdedora nunca é descartada:
  vira cópia local, com Restaurar.
- **Aparelho vazio**: ajustes e a apresentação inicial não contam como progresso, para que um navegador limpo
  recupere tudo sem perguntar.
- **Cópias**: até 8; se o armazenamento encher, as mais antigas saem primeiro. Se nem a cópia nova couber, nada é
  substituído e aparece um erro.
- **Carregamento**: o módulo de sincronização só é baixado quando está configurado (ou nos Ajustes); o carregamento
  inicial não cresce. O service worker não tem rota para api.github.com, e as chamadas usam `cache: 'no-store'`. A
  versão do app passou para 2.3.0, o que troca a revisão do pré-cache.
- **Dados no próprio repositório do app**: por escolha de quem mantém o app, os dados ficam no `sof-a` (público), na branch `dados`.
  O CI passou a ignorar a branch `dados`, para não rodar a cada envio de progresso. O deploy só roda em `main`.
