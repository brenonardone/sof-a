# Auditoria do Sofía (v2.1.0)

Feita em dezembro de 2026, lendo o código (`src/`), os dados (`data/`), os scripts e os
workflows, e usando o app no navegador (Playwright) em 360, 768 e 1280 px.

Prioridades:
- **Crítico**: pode perder dados do usuário ou deixar o app inutilizável. Corrigido na fase 1.
- **Importante**: bug visível, falta de tratamento de erro ou inconsistência que atrapalha. Corrigido nas fases 2 a 5.
- **Desejável**: melhoria de qualidade, sem impacto direto para quem usa.

## Crítico (corrigidos na fase 1)

| # | Problema | Onde | Correção |
|---|---|---|---|
| C1 | Se o progresso salvo estivesse corrompido (JSON ilegível), o app recomeçava do zero e **sobrescrevia** os dados no primeiro salvamento. | `core/storage.ts` (`load`) | O conteúdo ilegível é guardado em `sofia:corrompido` antes de recomeçar, e a pessoa recebe um aviso. |
| C2 | Armazenamento cheio ou bloqueado (modo privado) falhava em silêncio: a pessoa estudava e perdia tudo ao fechar. | `core/storage.ts` (`save`) | Aviso visível uma vez, com a orientação de exportar o progresso. O app segue funcionando em memória. |
| C3 | Importar um arquivo **substituía** o progresso sem perguntar e sem cópia. | `views/progress.ts` | Conferência antes (resumo do arquivo + confirmação), cópia de segurança automática e botão **Desfazer**. |
| C4 | "Apagar todo o progresso" usava `confirm()` do navegador e não tinha como desfazer. | `views/progress.ts` | Diálogo acessível, cópia de segurança e **Desfazer**. |
| C5 | Falha ao carregar uma tela (offline sem cache, ou arquivo de uma versão antiga depois de um deploy) deixava a tela em branco, sem saída. | `router.ts` | Tela "Algo deu errado" com **Recarregar** e **Voltar ao início**. |
| C6 | Falha ao carregar puzzles deixava "Carregando puzzles…" para sempre. | `views/tactics.ts` | Mensagem clara e botão **Tentar de novo**. |
| C7 | Troca rápida de telas podia desenhar a tela antiga por cima da nova (corrida entre carregamentos). | `router.ts` | Cada navegação tem um número; resultados atrasados são descartados. |
| C8 | Erros inesperados de JavaScript não tinham nenhum tratamento. | `main.ts` | Tratador global (`error` e `unhandledrejection`) com aviso discreto. |
| C9 | `localStorage` inacessível (alguns navegadores bloqueiam o acesso) quebrava o app já na abertura. | `core/storage.ts` | Acesso protegido; o app abre sem armazenamento. |

## Importante

| # | Problema | Onde | Fase |
|---|---|---|---|
| I1 | Textos com plural improvisado: "puzzle(s)", "posição(ões)", "exercício(s)". | `i18n/pt-BR.ts` | 1 (corrigido: plural de verdade com `{n\|singular\|plural}`) |
| I2 | Sequência diária e Revisar erros carregavam os 18 temas **um por vez**. | `views/tactics.ts`, `core/puzzles.ts` | 1 (corrigido: em paralelo) |
| I3 | Escolher o mesmo arquivo de importação duas vezes não fazia nada. | `views/progress.ts` | 1 (corrigido) |
| I4 | Validação manual (sem schema) do progresso importado: tipos internos (cartões, atividade) entravam sem conferência. | `core/storage.ts` | 2 |
| I5 | Dados em `data/` (glossário, aulas, trilhas, mestres) sem validação de formato em tempo de teste. | `data/`, `tests/` | 2 |
| I6 | PGN importado: erro genérico em alguns casos; sem limite de tamanho. | `core/openings.ts` | 2 |
| I7 | Sem testes de ponta a ponta nem medição de cobertura. | `tests/` | 2 |
| I8 | Muitos textos fixos nas telas, fora do dicionário (`i18n`): Mestres (14), Aberturas (18), Trilhas (6). | `views/` | 3 (parcial) |
| I9 | Carregamento sem esqueleto: só o texto "Carregando…". | `views/` | 3 |
| I10 | Rota desconhecida caía na tela inicial sem avisar. | `router.ts` | 3 |
| I11 | Primeira abertura do app sem orientação (nível, objetivo, meta). | `views/home.ts` | 3 |
| I12 | Ajustes numa lista longa, sem seções nem busca, e sem "Sobre" com a versão. | `views/settings.ts` | 3 e 4 |
| I13 | Catálogo ECO (366 kB) carregado inteiro ao abrir qualquer abertura. | `core/openings.ts` | 5 |
| I14 | CI sem testes e2e, Lighthouse e verificação de acessibilidade automática. | `.github/workflows` | 5 e 6 |

## Desejável

| # | Problema | Onde |
|---|---|---|
| D1 | Código parecido em três lugares para navegar lances (Aprender, partida do mestre, quiz). | `views/openings.ts`, `views/masters.ts` |
| D2 | Asserções `!` (não nulo) em 23 pontos das telas; trocar por verificações explícitas onde houver risco. | `views/` |
| D3 | `views/openings.ts` com quase 800 linhas; dividir em Aprender, Treinar e Importar. | `views/openings.ts` |
| D4 | Cores fixas em alguns pontos do CSS (setas e destaques), fora dos tokens. | `styles/main.css` |
| D5 | Falta de arquivos de comunidade (CONTRIBUTING, código de conduta, segurança) e Dependabot. | raiz do repositório |

## Pontos lentos medidos

- JS inicial: 35,5 kB (13,3 kB gzip) + CSS 41,3 kB (10,2 kB gzip). Telas e temas de puzzles já são carregados sob demanda.
- O maior pedaço é o catálogo ECO (366 kB), carregado ao abrir uma abertura (I13).
- Sequência diária: 18 requisições em série (I2, corrigido).

## Como esta auditoria foi feita

- Leitura dos módulos de `src/core`, `src/views`, `src/ui` e dos scripts.
- Busca por padrões de risco: `catch {}` vazios, `!` não nulo, `confirm()`, `any`, `innerHTML` (nenhum `any` nem `innerHTML` encontrado).
- Testes manuais com Playwright: navegação rápida entre telas, importação de arquivo inválido, armazenamento cheio simulado.
