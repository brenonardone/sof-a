# Acessibilidade

Meta: Lighthouse Acessibilidade ≥ 95. Resultado atual: **100** em Início, Táticas,
puzzle, Treinar abertura, Progresso e Ajustes.

## Como jogar sem mouse

| Tecla | Ação |
| --- | --- |
| `Tab` | Chega ao tabuleiro, ao campo de lance e aos botões |
| Setas | Movem o cursor pelo tabuleiro (respeitando a orientação) |
| `Enter` / `Espaço` | Seleciona a peça e depois a casa de destino |
| `Esc` | Cancela a seleção |

Cada movimento do cursor anuncia a casa e a peça ("e4, Cavalo branco").

## Digitar lances

O campo "Digite seu lance" aceita:

- Português: `e4`, `Cf3`, `Bxc4`, `Dd1`, `Tae1`, `Rf1`, `e8=D`
- Inglês: `Nf3`, `Qd1`, `e8=Q`
- Roques: `O-O`, `0-0`, `roque`, `roque pequeno`, `roque grande`
- UCI: `e2e4`, `g1-f3`, `e7e8c`
- `x`, `+`, `#`, `!` e `?` são opcionais.

`R` é **Rei** em português. Se o rei não puder ir à casa, o Sofía tenta Torre (inglês).

## Leitores de tela

- Os lances são anunciados em `aria-live` ("Cavalo captura em f7, xeque").
- O feedback (certo/errado/dica) usa `role="status"` ou `role="alert"` e também tem
  ícone e texto, nunca só cor.
- Ao trocar de tela, o foco vai para o título (`h1`) e o título da página muda.
- Os gráficos têm `<title>`/`<desc>` e uma tabela com os mesmos dados.
- É possível desligar o anúncio de lances em Ajustes.

## Visual

- Temas claro, escuro e alto contraste (inclusive alto contraste escuro).
- Tabuleiros: clássico, azul, daltonismo (azul/laranja) e alto contraste (preto e branco).
- Peças com contorno reforçado.
- Respeita `prefers-reduced-motion` e `prefers-color-scheme`.
- Alvos de toque com pelo menos 48 px e foco sempre visível.

## Como testar

```bash
npm run build && npm run preview
npx lighthouse http://localhost:4173/ --only-categories=accessibility
```

Testes manuais recomendados: NVDA + Firefox, VoiceOver no iOS/macOS, TalkBack no Android.
