# Contribuindo com o Sofía

Obrigado! Toda ajuda conta: corrigir um lance, escrever a explicação de uma variante, testar com
leitor de tela ou relatar um erro. Ao participar, você concorda com o
[Código de Conduta](CODE_OF_CONDUCT.md).

## Preparar o ambiente

Precisa do Node 22.

```bash
npm ci
npm run dev          # abre em http://localhost:5173
```

## Antes de abrir um pull request

```bash
npm run lint         # ESLint + TypeScript
npm test             # testes unitários (inclui a validação de todos os dados de data/)
npm run openings     # todos os lances das aberturas são legais?
npm run build        # build de produção
npm run e2e          # opcional: fluxos no navegador, axe, offline e responsividade
```

O CI roda tudo isso, mais o Lighthouse (acessibilidade 100, desempenho ≥ 90).

## Regras do projeto

- **Commits curtos, claros e em português**, no formato `tipo: descrição`
  (`feat`, `fix`, `perf`, `docs`, `test`, `ci`, `dados`). Ex.: `feat: adiciona Defesa Pirc`.
- **Textos da interface** ficam em `src/i18n/pt-BR.ts`, não direto no código.
- **Acessibilidade não é opcional:** tudo funciona por teclado, com leitor de tela e em 360 px.
- **Cores e espaçamentos** só pelos tokens de `src/styles/tokens.css`.
- **Conteúdo de xadrez:**
  - formatos em `docs/formato-aberturas.md` e `docs/formato-mestres.md`;
  - todo lance é validado com o chess.js (`npm run openings` e os testes);
  - fatos históricos só com fonte verificável; o que estiver em dúvida vai para `docs/fontes.md`;
  - textos próprios ou de domínio público/CC0. Não copie de livros nem de sites com direitos autorais.
- **Mudanças que o usuário percebe** entram no `CHANGELOG.md`, em "Não lançado".
- Decisões de projeto que não sejam óbvias vão para `docs/decisoes.md`.

## Versões e releases

Seguimos [versionamento semântico](https://semver.org/lang/pt-BR/):

- **MAJOR** quando o formato do progresso muda sem migração, ou algo deixa de existir;
- **MINOR** para funções e conteúdo novos;
- **PATCH** para correções.

Para lançar (mantenedores):

1. Mova as entradas de "Não lançado" do `CHANGELOG.md` para a nova versão, com a data.
2. `npm version minor` (ou `patch`/`major`): atualiza o `package.json` e cria a tag `vX.Y.Z`.
3. `git push --follow-tags`: o workflow `release.yml` testa, gera o build e publica o release no
   GitHub com as notas do CHANGELOG e a lista automática de PRs.
