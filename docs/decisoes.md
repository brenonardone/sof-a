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
