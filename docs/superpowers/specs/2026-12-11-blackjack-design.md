# Blackjack (recriação de jogo Flash) — Design

Data: 2026-12-11

## Intenção e porquê
O autor atuou em um jogo de blackjack em Flash e não tem mais o código nem o .swf.
Só restam vídeos do gameplay. Ele quer recriar o jogo para o **portfólio**: abrir
no navegador por um link, mostrar o que foi feito e ter código limpo para avaliadores.

## Objetivos
- Blackjack jogável no navegador, em português, visual fiel ao print do original:
  mesa oval verde sobre madeira, crupiê e bandeja de fichas no topo, baralho no canto,
  jogador "Juca" (início: 1015 fichas) no assento 3 e BOT 5, BOT 4, BOT 2 e BOT 1
  com saldos próprios (correção: o print mostra 4 bots; o Juca ocupa o lugar do "BOT 3").
- Regras impressas na mesa: blackjack paga 3 para 2; seguro paga 2 para 1;
  crupiê mantém em 17 e pede em 16.
- Fichas de 1, 5, 25, 100, 500, 1k, 5k.
- Apostas: apostar, aposta anterior, próxima rodada.
- Jogadas: pedir, dobrar (2x), manter, correr (desistir), dividir.
- Ícones de som, informação e fechar.
- Bots jogam pela estratégia básica.
- Baralho embaralhado de verdade; animações simples de distribuir/virar cartas.
- README com créditos (autor atuou no jogo original) e nota do que foi recriado.
- Retrato do Juca trocável por imagem fornecida pelo autor (começa com um espaço/placeholder).

## Não objetivos
- Não é conversão do .swf nem reaproveita assets do vídeo.
- Sem multiplayer real, contas, backend ou dinheiro real.
- Segundo vídeo fora do escopo desta entrega (projeto separado, depois).

## Anti-objetivos (seria falha mesmo funcionando)
- Visual genérico que não lembra o original.
- Código ilegível ou monolítico: o portfólio é lido por avaliadores.
- Copiar imagens/sons do vídeo.

## Restrições
- Vite + TypeScript puro, sem framework de UI; publicação automática no GitHub Pages.
  (TypeScript escolhido pelo autor: o original era ActionScript 3, também tipado.)
- Tudo em português.

## Abordagens consideradas
1. **Vite + TypeScript puro (escolhida)**: tipado como o ActionScript original, link
   instantâneo no Pages, código legível. Custo: passo de build e animações à mão.
2. Phaser: bom para jogos, mas exagero para mesa de cartas e adiciona dependência.
3. React: componentes organizados, mas exige build e não agrega ao tema.

Escolha: nº 1, aprovada pelo autor (pediu TypeScript pela herança do ActionScript).

## Decisões do assistente (a validar)
- Arte (mesa, fichas, botões, cartas) redesenhada em CSS/SVG no estilo do print, numa
  pasta de tema trocável. Não usa recortes do vídeo (baixa resolução e direitos de
  terceiros); se o autor obtiver autorização/arquivos originais, entram no tema sem
  mexer no código. Aprovado pelo autor.
- Lógica separada da interface (módulos: baralho, regras, bots, UI) e com testes
  simples da lógica.
- Persistência opcional do saldo no navegador (localStorage).

## Fica para o construtor
Layout exato, animações, sons (se houver, gerados ou livres de direitos),
organização de arquivos, regras de borda (dividir ases, seguro com vários jogadores).
