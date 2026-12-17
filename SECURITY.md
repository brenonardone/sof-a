# Segurança

O Sofía roda só no navegador: não tem servidor, contas nem banco de dados. O progresso fica no
`localStorage` do aparelho. Mesmo assim, problemas de segurança podem existir (por exemplo, um
arquivo de progresso ou um PGN importado que execute código, ou uma dependência vulnerável).

## Versões com suporte

Só a versão publicada em https://brenonardone.github.io/sof-a/ (a mais recente do branch `main`).

## Como relatar uma vulnerabilidade

**Não abra uma issue pública.** Use o
[relato privado de vulnerabilidade](https://github.com/brenonardone/sof-a/security/advisories/new)
do GitHub, com:

- o que acontece e o impacto;
- passos ou um arquivo para reproduzir;
- a versão (Ajustes → Sobre) e o navegador.

Respondemos assim que possível. Depois da correção, o relato pode ser publicado com o seu crédito,
se você quiser.

## O que já fazemos

- Progresso importado e PGN colado são validados antes de serem usados (tamanho máximo, formato e
  lances legais); itens inválidos são descartados.
- Nenhum texto vindo de arquivo importado é inserido como HTML.
- Dependências conferidas pelo Dependabot e pelo `npm audit`.
