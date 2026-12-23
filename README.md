# Sofía

[![CI](https://github.com/brenonardone/sof-a/actions/workflows/ci.yml/badge.svg)](https://github.com/brenonardone/sof-a/actions/workflows/ci.yml)
[![Deploy](https://github.com/brenonardone/sof-a/actions/workflows/deploy.yml/badge.svg)](https://github.com/brenonardone/sof-a/actions/workflows/deploy.yml)
[![Licença: GPL v3](https://img.shields.io/badge/licen%C3%A7a-GPL--3.0-5b6b3a)](LICENSE)
[![Versão](https://img.shields.io/github/package-json/v/brenonardone/sof-a?label=vers%C3%A3o&color=5b6b3a)](CHANGELOG.md)
[![Acessibilidade](https://img.shields.io/badge/Lighthouse%20acessibilidade-100-4f8a4b)](docs/desempenho.md)

**Estudo de xadrez prático, acessível e gratuito.** Aberturas, táticas e grandes
mestres, direto no navegador, no celular ou no computador, mesmo offline. Sem conta,
sem anúncios, sem servidor: seu progresso fica no seu aparelho.

**Acesse:** https://brenonardone.github.io/sof-a/

<p align="center">
  <img src="docs/prints/inicio.png" alt="Tela inicial com o próximo passo recomendado, faixa com sequência, acertos e revisões, e lista de metas e conquistas" width="49%">
  <img src="docs/prints/aberturas-aprender.png" alt="Modo Aprender da Abertura Italiana com seta mostrando a ideia do lance Bc4" width="49%">
</p>
<p align="center">
  <img src="docs/prints/aberturas.png" alt="Biblioteca de aberturas com busca, filtros e favoritos" width="49%">
  <img src="docs/prints/taticas.png" alt="Puzzle de garfo com a dica marcando a peça a mover" width="49%">
</p>
<p align="center">
  <img src="docs/prints/mestre-tal.png" alt="Página de Mikhail Tal com resumo, lição do mestre e aberturas favoritas" width="49%">
  <img src="docs/prints/progresso.png" alt="Painel de progresso com pontos fracos e gráficos" width="49%">
</p>
<p align="center">
  <img src="docs/prints/ajustes.png" alt="Ajustes organizados em seções, com busca, som, acessibilidade e a versão do app" width="49%">
  <img src="docs/prints/celular-escuro.png" alt="Treino da Caro-Kann no celular com tema escuro e barra de navegação inferior" width="24%">
</p>

## O que tem

### Aberturas
- **92 famílias e 455 variantes**: Italiana, Ruy López, Berlim, Escocesa, Vienense, Gambito do Rei,
  Evans, Ponziani, Danês, Sicilianas (Najdorf, Dragão, Sveshnikov, Taimanov, Kan, Scheveningen e os
  sistemas Alapin, Fechada, Rossolimo, Moscou, Smith-Morra e Grand Prix), Francesa, Caro-Kann,
  Gambito da Dama, Eslava, Ragozin, Catalã, Nimzo-Índia, Índia do Rei, Grünfeld, Londres, Veresov,
  Inglesa, Réti, Polonesa, gambitos para iniciantes (Letão, Stafford, Englund, Fried Liver) e muitas outras.
- Cada abertura tem lado, nível, código ECO, **ideia central**, **plano de jogo**, **erros comuns**,
  **estrutura de peões** e o **plano do adversário**.
- **Aprender**: lance a lance, com o **porquê** de cada lance e setas no tabuleiro.
- **Armadilhas famosas** (Légal, Fried Liver, Elefante, Lasker…) com o botão *Ver armadilha*.
- **Treinar**: o Sofía joga o adversário e você acha o lance. Errou? Ele explica por que o lance
  falha, mostra o certo e dá uma dica conceitual. Dicas progressivas: peça → casa → resposta.
- Modos: todas as linhas, uma linha, **relâmpago** (só o que você errou), jogar de brancas ou pretas.
- Busca, filtros (cor, nível, 1.e4/1.d4/flanco), **favoritos** e *Continuar de onde parei*.
- **Importar PGN** próprio para treinar uma linha pessoal.
- **Repetição espaçada** (SM-2) por posição.

### Táticas
- **15.113 puzzles** da [Lichess Puzzle Database](https://database.lichess.org/#puzzles) (CC0)
  em **44 temas**, cada um em 4 faixas de rating (iniciante, intermediário, avançado e mestre):
  mates (1, 2, 3, 4 ou mais, corredor, sufocado, Anastasia, árabe, Boden, dois bispos, cauda de
  andorinha, gancho), garfo, cravada, espeto, raio X, ataque e xeque descoberto, xeque duplo, desvio,
  atração, interferência, desobstrução, lance intermediário, peça solta e presa, remoção do defensor,
  sacrifício, lance silencioso, defesa, zugzwang, ataque ao rei, f2/f7, abertura, meio-jogo, vantagem
  decisiva, equalizar, promoção e finais de peões, torres, bispos, cavalos e dama.
- Cada puzzle aparece em um tema só e tem todos os lances conferidos com o chess.js.
- **Puzzles de abertura**: táticas de partidas reais de 74 aberturas do repertório, a partir da página
  de cada abertura.
- **Aprenda o padrão**: mini-aula com regra de ouro e 3 exemplos guiados antes de praticar.
- **Nível adaptativo**: seu rating sobe e desce conforme os acertos.
- Dicas progressivas, **timer** opcional, explicação do tema e o lance vencedor animado no fim.
- **Sequência diária** (10 puzzles) e **Revisar erros**.

### Grandes Mestres
- **62 mestres**, de Philidor a Gukesh: precursores, campeões e campeãs mundiais, a escola soviética,
  a nova geração e brasileiros, cada um com 3 a 5 partidas comentadas.
- Estilo, características, aberturas favoritas (com link para o repertório), *Lição do mestre*,
  partidas famosas comentadas com tabuleiro para reproduzir, mini-quiz e
  *Treinar no estilo de…* (puzzles dos temas que o mestre mais usava).
- **Descubra seu estilo**: 10 perguntas que sugerem o mestre mais parecido com você,
  aberturas e uma trilha de estudo.

### Partidas comentadas e finais
- **223 partidas**: Imortal, Sempre-Viva, Ópera, Partida do Século, Kasparov x Topalov, Deep Blue,
  matches pelo título mundial, jogadoras, brasileiros e a nova geração.
- Contexto, abertura (com link), momentos-chave com setas, comentários nos lances críticos, lições e mini-quiz.
- **Adivinhe o lance**: jogue pelo vencedor e ganhe pontos por lance.
- Filtros por mestre, abertura, tema, época e nível; favoritas e progresso por partida.
- **Finais essenciais**: Lucena, Philidor, oposição, regra do quadrado e outros, jogando contra o motor.

### Estudo guiado e progresso
- **Primeiro acesso** com três perguntas (nível, objetivo e minutos por dia).
- **Início** com o **próximo passo recomendado** (revisões, erros, sequência diária ou ponto fraco)
  e o motivo, *Continuar de onde parei*, **meta do dia** e **meta da semana**.
- **Conquistas** simples ligadas a hábitos de estudo (sem pontos nem ranking).
- **7 trilhas**: *Iniciante 30 dias*, *Intermediário 60 dias*, *Táticas por tema*, *Repertório de 1.e4*,
  *Repertório de 1.d4*, *Repertório contra 1.e4 com as pretas* e *Finais essenciais*, com meta diária de 5, 10 ou 20 minutos.
- Painel com sequência, acertos, rating, minutos da semana, **heatmap** de dias estudados,
  evolução semanal e acertos por tema e por abertura (SVG puro, sem biblioteca).
- **Pontos fracos**: os 3 temas ou aberturas com mais erros, com *Treinar agora*.
- **Exportar/importar** o progresso em JSON (formato versionado, com migração automática).
  Importar mostra um resumo e pede confirmação; apagar e importar podem ser desfeitos.
- **Analisar posição** com o Stockfish (WebAssembly), baixado só quando você pede, ou antes, em
  *Ajustes → Uso offline*, para analisar sem internet.
- **Sons** opcionais (lance, captura, xeque, acerto, erro) com volume.
- **Funciona offline** depois do primeiro acesso e **instala** no celular e no computador, com
  atalhos no ícone. Avisa quando há versão nova, sem interromper o treino.
- **Busca global** (tecla `/` ou a lupa no topo): aberturas, variantes, mestres, partidas, temas táticos,
  finais, trilhas e glossário num só lugar.
- **Tudo ligado**: a abertura mostra as partidas e os mestres que a jogam; o mestre leva às aberturas, às
  partidas e aos puzzles do estilo dele; cada puzzle resolvido leva à mini-aula do tema.
- **Glossário** com 135 termos (cravada, garfo, zugzwang, oposição…) acessível de qualquer tela.

### Sincronização com o GitHub (opcional)

O progresso fica no navegador. Para não perder nada ao limpar o navegador ou trocar de aparelho, o Sofía pode
guardar uma cópia num arquivo `dados.json` num repositório seu do GitHub. Não há servidor: o app fala direto com a
API do GitHub.

1. Crie um repositório **privado**, por exemplo `sofia-dados` (pode ser vazio, com um README).
2. Crie um token em **github.com › Settings › Developer settings › Fine-grained tokens**:
   - em *Repository access*, escolha **Only select repositories** e marque só esse repositório;
   - em *Repository permissions*, dê **Contents: Read and write**. Nada mais é necessário.
3. No Sofía, abra **Ajustes › Sincronização**, preencha o repositório (`usuario/repositorio`), a branch (padrão
   `dados`) e o token, e toque em **Conectar**. Repita nos outros aparelhos com o mesmo repositório.

Como funciona:
- O arquivo tem o mesmo formato da exportação do Progresso, mais o campo `atualizadoEm`.
- Envia uns 4 s depois de cada alteração; busca ao abrir o app, ao voltar para ele e quando a internet volta.
- **Nunca grava na branch padrão** do repositório (a que publicaria o site). Se a branch de dados não existir, ela é
  criada.
- Ao conectar, se este aparelho estiver vazio, recupera tudo do GitHub. Se os dois lados tiverem dados diferentes, o
  app pergunta qual manter. Em conflito depois disso, vence a alteração mais recente.
- A versão substituída nunca some: as últimas 8 ficam em **Ajustes › Sincronização › Cópias de segurança**, com o
  botão Restaurar.
- Sem internet, a alteração fica pendente e é enviada depois.
- O **token fica só neste aparelho**. Ele não entra no backup, nas cópias nem no arquivo do GitHub. "Desconectar"
  apaga o token e mantém o progresso.

> **Atenção: repositório público.** Num repositório público, qualquer pessoa pode ver o `dados.json` no github.com
> (o histórico de estudo, não o token). O app avisa quando o repositório é público. Prefira um repositório privado
> e separado do código do app: assim os envios também não disparam o CI.

### Visual e acessibilidade
- Visual calmo e minimalista: o tabuleiro em destaque, tema **claro, escuro ou automático**, alto contraste opcional.
- Paleta "calma e natural" (branco egípcio e verde musgo). Três tabuleiros (musgo, areia e grafite),
  destaques para **daltonismo** (azul e laranja), tamanho de fonte ajustável e **reduzir animações**.
- Mover peças com **toque/clique**, **arraste** ou **teclado**, ou **digitar o lance**
  (`e4`, `Cf3`, `O-O`, `e2e4`; aceita letras em português e inglês).
- Lances e feedback anunciados para **leitores de tela** (`aria-live`).
- Alvos de toque de pelo menos 44 px, foco visível só na navegação por teclado.
- Lighthouse: **Acessibilidade 100** em todas as telas e **Desempenho 95–100**
  (medições em [docs/desempenho.md](docs/desempenho.md)). O CI roda Lighthouse e axe a cada mudança.

Mais detalhes em [docs/ACESSIBILIDADE.md](docs/ACESSIBILIDADE.md).
O visual segue o [design system](docs/design-system.md): tokens, tipografia, componentes e regras de uso.

### Atalhos de teclado

| Tecla | Ação |
|---|---|
| `←` `→` | Lance anterior / próximo (Aprender e partidas) |
| `Home` | Volta ao início da linha |
| `Espaço` | Dica (táticas e treino de aberturas) |
| `F` | Virar o tabuleiro |
| `A` | Analisar a posição com o motor |
| `N` | Próximo puzzle / próxima linha |
| `/` | Buscar no app |
| `G` | Abrir o glossário |
| `?` | Mostrar os atalhos |
| Setas + `Enter` | No tabuleiro: mover o cursor e selecionar a casa |
| `Esc` | Cancelar a seleção ou fechar diálogos |

## Rodar localmente

Requer Node.js 22.

```bash
npm ci
```

```bash
npm run dev
```

Abre em http://localhost:5173. Outros comandos:

```bash
npm test               # testes unitários (Vitest), inclui a validação de todos os dados
npm run test:coverage  # cobertura de src/core (mínimo exigido)
npm run lint           # ESLint + checagem de tipos
npm run openings       # valida todas as aberturas com chess.js
npm run build          # gera dist/ (com service worker)
npm run size           # tamanho do carregamento inicial (orçamento de 32 kB gzip)
npm run e2e            # Playwright: fluxos, axe, offline e responsividade (precisa do build)
npm run lhci           # Lighthouse CI nas telas principais (precisa do build e do Chrome)
npm run preview        # serve dist/ localmente
```

### Regenerar os puzzles

```bash
curl -LO https://database.lichess.org/lichess_db_puzzle.csv.zst
```

```bash
npm run puzzles -- lichess_db_puzzle.csv.zst --per-bucket 92
```

Precisa do comando `zstd` instalado (ou passe o CSV já descompactado). O workflow
`puzzles.yml` faz isso toda semana e abre um pull request.

## Estrutura

```
data/openings/   aberturas (JSON com variantes em PGN comentado)
data/eco/        catálogo de nomes e códigos ECO (lichess-org/chess-openings)
data/puzzles/    puzzles por tema/nível, aberturas.json e index.json
data/masters/    mestres e partidas famosas (gerados de scripts/masters-src)
data/games/      partidas comentadas (geradas de scripts/games-src)
data/endgames.json  finais essenciais
data/*.json      glossário, mini-aulas, trilhas e quiz de estilo
scripts/         geração e validação de puzzles, aberturas e mestres
src/core/        lógica pura e testada (SM-2, lances, aberturas, rating, estatísticas…)
src/engine/      Stockfish em Web Worker (carregado sob demanda)
src/ui/          tabuleiro acessível, gráficos, ícones, diálogos
src/views/       telas
src/styles/      tokens.css (cores, tipografia, espaçamentos) e main.css
src/i18n/        textos da interface
tests/           testes unitários
e2e/             testes de ponta a ponta (Playwright + axe)
docs/            formatos, fontes, decisões, auditoria, desempenho, acessibilidade e prints
```

## Como contribuir

Leia o [guia de contribuição](CONTRIBUTING.md) e o [Código de Conduta](CODE_OF_CONDUCT.md).
Em resumo:

1. Faça um fork e crie um branch.
2. `npm ci`, faça a mudança, rode `npm run lint && npm test && npm run openings && npm run build`.
3. Abra um pull request (há um modelo com checklist). O CI roda lint, tipos, validação dos dados,
   testes com cobertura, build, e2e com axe e Lighthouse.

Erros e ideias: use os [modelos de issue](https://github.com/brenonardone/sof-a/issues/new/choose).
Problemas de segurança: veja [SECURITY.md](SECURITY.md).

Ideias bem-vindas: novas aberturas e variantes, melhores explicações, fotos livres dos
mestres, traduções, testes com leitores de tela (NVDA, VoiceOver, TalkBack).

### Como adicionar uma abertura

Crie `data/openings/<id>.json` (o `id` igual ao nome do arquivo):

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
    { "name": "Linha principal", "pgn": "1. e4 {Ocupa o centro.} e5 2. Nf3 {Ataca e5. [%cal Gf3e5]} Nc6 3. Bc4 {Mira f7.}" }
  ]
}
```

- Lances em notação inglesa (`Nf3`, `Bxc4`, `O-O`); na tela aparecem em português.
- Comentário entre `{chaves}` depois do lance, explicando **por que** ele é jogado.
- Setas `[%cal Gc4f7]` e casas `[%csl Rf7]` dentro do comentário.
- Cada família precisa de 3 a 8 variantes. Depois rode `npm run openings`: o script joga
  todos os lances com o chess.js e falha se houver lance ilegal ou variante repetida.

Formato completo em [docs/formato-aberturas.md](docs/formato-aberturas.md).
Para mestres, veja [docs/formato-mestres.md](docs/formato-mestres.md); para partidas comentadas e finais, [docs/formato-partidas.md](docs/formato-partidas.md).

## Roadmap

O que vem por aí (a ordem pode mudar):

- [x] **Mais aberturas**: 92 famílias e 455 variantes, com estruturas de peões e planos para os dois lados.
- [x] **Mais puzzles**: 15.113 puzzles em 44 temas, separados em 4 faixas de rating.
- [x] **Partidas comentadas**: 223 partidas, modo *Adivinhe o lance* e trilha *Finais essenciais*.
- [x] **Mais mestres**: 62, com campeões e campeãs mundiais, precursores, a nova geração e brasileiros.
- [x] **Busca global** e ligações entre aberturas, partidas, mestres e temas; 7 trilhas e glossário com 135 termos.
- [ ] Testes com leitores de tela reais (NVDA, VoiceOver, TalkBack) e ajustes a partir deles.
- [ ] Tradução para espanhol e inglês (a estrutura de i18n já existe).

Feito recentemente (veja o [CHANGELOG](CHANGELOG.md)): robustez do progresso salvo, apresentação
inicial, metas e conquistas, Ajustes com busca, sons, motor offline, CI com Lighthouse e axe.

## Versões

Seguimos [versionamento semântico](https://semver.org/lang/pt-BR/). Cada tag `vX.Y.Z` gera um
[release](https://github.com/brenonardone/sof-a/releases) com as notas do CHANGELOG e o site
empacotado. A versão em uso aparece em *Ajustes → Sobre*.

## Licença e créditos

Sofía é software livre sob a **GNU GPL v3.0 ou posterior** (veja [LICENSE](LICENSE)).
Histórico de mudanças em [CHANGELOG.md](CHANGELOG.md).

- Puzzles: [Lichess Puzzle Database](https://database.lichess.org/#puzzles), domínio
  público (CC0). Obrigado ao [Lichess](https://lichess.org) e à sua comunidade.
- Nomes e códigos ECO: [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) (CC0).
- Regras e validação de lances: [chess.js](https://github.com/jhlywa/chess.js) (BSD-2-Clause).
- Tabuleiro: [chessground](https://github.com/lichess-org/chessground) (GPL-3.0), do Lichess.
- Peças: conjunto *cburnett* (Colin M.L. Burnett, GPLv2+/CC BY-SA), incluído no chessground.
- Motor: [Stockfish](https://stockfishchess.org/) (GPL-3.0), versão WebAssembly de
  [stockfish.js](https://github.com/nmrugg/stockfish.js). Licença em `public/stockfish/COPYING.txt`.
- Ícones: [Lucide](https://lucide.dev) (ISC).
- Ferramentas de desenvolvimento (não vão para o app): Vite, Vitest, TypeScript, ESLint (MIT),
  Playwright (Apache-2.0), axe-core (MPL-2.0), Zod (MIT, só nos testes), Lighthouse (Apache-2.0).
- Código de Conduta adaptado do [Contributor Covenant](https://www.contributor-covenant.org/) 2.1 (CC BY 4.0).
- Textos das aberturas e dos mestres: escritos para o Sofía. Fatos a conferir em
  [docs/fontes.md](docs/fontes.md).
