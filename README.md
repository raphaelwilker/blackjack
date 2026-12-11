# Blackjack

Recriação em TypeScript de um jogo de blackjack em Flash do qual participei como ator. O código-fonte original se perdeu, então este projeto foi refeito do zero a partir de vídeos do jogo: as regras, a mesa e o comportamento foram reproduzidos, mas o código, a arte e os sons são novos.

![Mesa de blackjack durante uma rodada](docs/screenshot.jpg)

**Jogar:** _link do GitHub Pages (preencher depois do primeiro deploy)_

## O que tem

- Mesa em português com o Juca e quatro bots (BOT 5, BOT 4, BOT 2 e BOT 1), cada um com seu saldo.
- Regras escritas na mesa: blackjack paga 3 para 2, seguro paga 2 para 1, o crupiê mantém em 17 e pede em 16.
- Fichas de 1, 5, 25, 100, 500, 1k e 5k; botões de apostar, aposta anterior e próxima rodada.
- Jogadas: pedir, dobrar, manter, correr (desistir) e dividir (até 4 mãos).
- Bots que jogam pela estratégia básica de blackjack.
- Baralho de 6 jogos, embaralhado de verdade, com animações de distribuir e virar cartas.
- Sons gerados no navegador (Web Audio), saldo do Juca salvo no `localStorage`.

### Regras que escolhi onde o jogo original não deixava claro

- O crupiê confere o blackjack antes das jogadas.
- Pagamentos sempre em fichas inteiras (arredondados para baixo): blackjack com aposta ímpar paga meia ficha a menos; "correr" devolve metade da aposta, só na primeira jogada.
- O seguro custa metade da aposta (arredondada para baixo); só é oferecido ao Juca.
- Ases divididos recebem uma carta cada; 21 depois de dividir paga 1 para 1.
- Se o Juca ficar sem fichas, "reiniciar" devolve as 1015 fichas iniciais.

## Como rodar

```bash
npm install
npm run dev      # servidor local
npm test         # testes (Vitest)
npm run build    # gera dist/
```

## Estrutura

| Pasta | O que tem |
| --- | --- |
| `src/core` | Lógica pura, sem DOM e testada: cartas e baralho, regras e pagamentos, estratégia dos bots, motor da rodada, persistência. |
| `src/ui` | Mesa (`table.ts`), controles (`controls.ts`) e sons (`sound.ts`). |
| `src/theme` | Toda a arte, em SVG e CSS: fichas, cartas, ícones e estilos. Trocável sem mexer na lógica. |
| `public` | Arquivos estáticos. Coloque aqui `juca.png` para mostrar o retrato do Juca (sem ele aparece uma silhueta). |
| `docs` | Design e plano de implementação. |

## Publicação

O workflow em `.github/workflows/deploy.yml` roda os testes, gera o build e publica no GitHub Pages a cada push na `main`. Na primeira vez, ative em Settings → Pages → Source: **GitHub Actions**.

## Créditos

Jogo original em Flash: criado por terceiros; não reaproveito seu código nem seus arquivos. Esta é uma recriação independente, feita para portfólio.
