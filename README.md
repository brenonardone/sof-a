# Sofía

**Estudo de xadrez prático, acessível e gratuito.** Aberturas, táticas e grandes
mestres, direto no navegador, no celular ou no computador, mesmo offline. Sem conta,
sem anúncios, sem servidor: seu progresso fica no seu aparelho.

**Acesse:** https://brenonardone.github.io/sof-a/

<p align="center">
  <img src="docs/prints/inicio.png" alt="Tela inicial com o botão de continuar treino, sequência de dias, acertos e posições para revisar" width="49%">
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
  <img src="docs/prints/celular-escuro.png" alt="Treino da Caro-Kann no celular com tema escuro e barra de navegação inferior" width="260">
</p>

## O que tem

### Aberturas
- **44 famílias e 184 variantes**: Italiana, Ruy López, Escocesa, Vienense, Gambito do Rei,
  Siciliana (Najdorf, Dragão, Sveshnikov…), Francesa, Caro-Kann, Gambito da Dama, Eslava,
  Catalã, Nimzo-Índia, Índia do Rei, Grünfeld, Londres, Inglesa, Réti e muitas outras.
- Cada abertura tem lado, nível, código ECO, **ideia central**, **plano de jogo** e **erros comuns**.
- **Aprender**: lance a lance, com o **porquê** de cada lance e setas no tabuleiro.
- **Armadilhas famosas** (Légal, Fried Liver, Elefante, Lasker…) com o botão *Ver armadilha*.
- **Treinar**: o Sofía joga o adversário e você acha o lance. Errou? Ele explica por que o lance
  falha, mostra o certo e dá uma dica conceitual. Dicas progressivas: peça → casa → resposta.
- Modos: todas as linhas, uma linha, **relâmpago** (só o que você errou), jogar de brancas ou pretas.
- Busca, filtros (cor, nível, 1.e4/1.d4/flanco), **favoritos** e *Continuar de onde parei*.
- **Importar PGN** próprio para treinar uma linha pessoal.
- **Repetição espaçada** (SM-2) por posição.

### Táticas
- Cerca de **4.800 puzzles** da [Lichess Puzzle Database](https://database.lichess.org/#puzzles) (CC0)
  em **18 temas**: mates (1, 2, 3, corredor, Anastasia), garfo, cravada, espeto, ataque e xeque
  descoberto, xeque duplo, desvio, atração, peça solta, sacrifício, remoção do defensor,
  promoção e final de torres.
- **Aprenda o padrão**: mini-aula com regra de ouro e 3 exemplos guiados antes de praticar.
- **Nível adaptativo**: seu rating sobe e desce conforme os acertos.
- Dicas progressivas, **timer** opcional, explicação do tema e o lance vencedor animado no fim.
- **Sequência diária** (10 puzzles) e **Revisar erros**.

### Grandes Mestres
- **30 mestres**, de Morphy a Gukesh, incluindo mulheres pioneiras e brasileiros.
- Estilo, características, aberturas favoritas (com link para o repertório), *Lição do mestre*,
  partidas famosas comentadas com tabuleiro para reproduzir, mini-quiz e
  *Treinar no estilo de…* (puzzles dos temas que o mestre mais usava).
- **Descubra seu estilo**: 10 perguntas que sugerem o mestre mais parecido com você,
  aberturas e uma trilha de estudo.

### Estudo guiado e progresso
- **Trilhas**: *Iniciante 30 dias* e *Repertório de 1.e4*, com meta diária de 5, 10 ou 20 minutos.
- Painel com sequência, acertos, rating, minutos da semana, **heatmap** de dias estudados,
  evolução semanal e acertos por tema e por abertura (SVG puro, sem biblioteca).
- **Pontos fracos**: os 3 temas ou aberturas com mais erros, com *Treinar agora*.
- **Exportar/importar** o progresso em JSON (formato versionado).
- **Analisar posição** com o Stockfish (WebAssembly), baixado só quando você pede.
- **Glossário** (cravada, garfo, zugzwang…) acessível de qualquer tela.

### Visual e acessibilidade
- Visual calmo e minimalista: o tabuleiro em destaque, tema **claro, escuro ou automático**, alto contraste opcional.
- Paleta "calma e natural" (branco egípcio e verde musgo). Três tabuleiros (musgo, areia e grafite),
  destaques para **daltonismo** (azul e laranja), tamanho de fonte ajustável e **reduzir animações**.
- Mover peças com **toque/clique**, **arraste** ou **teclado**, ou **digitar o lance**
  (`e4`, `Cf3`, `O-O`, `e2e4`; aceita letras em português e inglês).
- Lances e feedback anunciados para **leitores de tela** (`aria-live`).
- Alvos de toque de pelo menos 44 px, foco visível só na navegação por teclado.
- Lighthouse: **Acessibilidade 100** e **Desempenho 95–96** nas telas principais.

Mais detalhes em [docs/ACESSIBILIDADE.md](docs/ACESSIBILIDADE.md).

### Atalhos de teclado

| Tecla | Ação |
|---|---|
| `←` `→` | Lance anterior / próximo (Aprender e partidas) |
| `Home` | Volta ao início da linha |
| `Espaço` | Dica (táticas e treino de aberturas) |
| `F` | Virar o tabuleiro |
| `A` | Analisar a posição com o motor |
| `N` | Próximo puzzle / próxima linha |
| `G` | Abrir o glossário |
| `?` | Mostrar os atalhos |
| Setas + `Enter` | No tabuleiro: mover o cursor e selecionar a casa |
| `Esc` | Cancelar a seleção ou fechar diálogos |

## Rodar localmente

Requer Node.js 20 ou mais novo.

```bash
npm install
```

```bash
npm run dev
```

Abre em http://localhost:5173. Outros comandos:

```bash
npm test           # testes unitários (Vitest)
npm run lint       # ESLint + checagem de tipos
npm run openings   # valida todas as aberturas com chess.js
npm run build      # gera dist/ (com service worker)
npm run preview    # serve dist/ localmente
```

### Regenerar os puzzles

```bash
curl -LO https://database.lichess.org/lichess_db_puzzle.csv.zst
```

```bash
npm run puzzles -- lichess_db_puzzle.csv.zst --per-bucket 110
```

Precisa do comando `zstd` instalado (ou passe o CSV já descompactado). O workflow
`puzzles.yml` faz isso toda semana e abre um pull request.

## Estrutura

```
data/openings/   aberturas (JSON com variantes em PGN comentado)
data/eco/        catálogo de nomes e códigos ECO (lichess-org/chess-openings)
data/puzzles/    puzzles gerados por tema + index.json
data/masters/    mestres e partidas famosas (gerados de scripts/masters-src)
data/*.json      glossário, mini-aulas, trilhas e quiz de estilo
scripts/         geração e validação de puzzles, aberturas e mestres
src/core/        lógica pura e testada (SM-2, lances, aberturas, rating, estatísticas…)
src/engine/      Stockfish em Web Worker (carregado sob demanda)
src/ui/          tabuleiro acessível, gráficos, ícones, diálogos
src/views/       telas
src/styles/      tokens.css (cores, tipografia, espaçamentos) e main.css
src/i18n/        textos da interface
tests/           testes unitários
docs/            planos, formatos, fontes, acessibilidade e prints
```

## Como contribuir

1. Faça um fork e crie um branch.
2. `npm install`, faça a mudança, rode `npm run lint && npm test`.
3. Abra um pull request explicando o que mudou. O CI roda lint, validação das aberturas,
   testes e build.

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
Para mestres e partidas, veja [docs/formato-mestres.md](docs/formato-mestres.md).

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
- Textos das aberturas e dos mestres: escritos para o Sofía. Fatos a conferir em
  [docs/fontes.md](docs/fontes.md).
