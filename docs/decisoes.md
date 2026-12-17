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
