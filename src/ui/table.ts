import { ACE_SOFT_PENALTY, BLACKJACK_TOTAL, handValue, isBust, type Card } from "../core/cards";
import { chipsFor, type Game, type HandState, type Seat } from "../core/game";
import type { Outcome } from "../core/rules";
import { cardSvg, type SvgAttrs } from "../theme/cards";
import { chipSvg } from "../theme/chips";
import { silhouetteSvg } from "../theme/icons";
import { tableMarkup } from "./table-markup";

const MAX_CHIPS_SHOWN = 6;

const OUTCOME_LABEL: Record<Outcome, string> = {
  blackjack: "Blackjack!",
  win: "Ganhou",
  push: "Empate",
  lose: "Perdeu",
  surrender: "Correu",
};

/**
 * O que a mesa mostrava no último desenho. Serve para animar só o que é novo:
 * quantos itens cada lista já tinha e se a carta virada do crupiê estava escondida.
 */
interface SeatMemory {
  chips: number;
  hands: number[];
}

interface RenderMemory {
  dealerCards: number;
  holeHidden: boolean;
  seats: Map<string, SeatMemory>;
}

interface RenderState {
  game: Game;
  memory: RenderMemory;
}

const emptyMemory = (): RenderMemory => ({ dealerCards: 0, holeHidden: true, seats: new Map() });

const bound = new WeakMap<HTMLElement, RenderState>();

/** Entrega, em ordem, o atraso de animação de cada elemento novo do desenho atual. */
class AnimationQueue {
  private next = 0;
  take(): number {
    return this.next++;
  }
}

/** Itens a partir de `alreadyShown` são novos: devolve classe e atraso; os antigos não recebem nada. */
function animationFor(index: number, alreadyShown: number, className: string, queue: AnimationQueue): SvgAttrs {
  return index >= alreadyShown ? { className, delay: queue.take() } : {};
}

function required<T extends Element>(parent: ParentNode, selector: string): T {
  const element = parent.querySelector<T>(selector);
  if (!element) throw new Error(`Elemento não encontrado na mesa: ${selector}`);
  return element;
}

function totalLabel(cards: readonly Card[]): string {
  const { total, soft } = handValue(cards);
  return soft && total < BLACKJACK_TOTAL ? `${total - ACE_SOFT_PENALTY}/${total}` : String(total);
}

function resultLabel(hand: HandState): string {
  if (!hand.outcome) return "";
  return hand.outcome === "lose" && isBust(hand.cards) ? "Estourou" : OUTCOME_LABEL[hand.outcome];
}

function handHtml(hand: HandState, active: boolean, alreadyShown: number, queue: AnimationQueue): string {
  const cards = hand.cards.map((card, i) => cardSvg(card, animationFor(i, alreadyShown, "deal-in", queue))).join("");
  const result = resultLabel(hand);
  const outcome = hand.outcome ? ` ${hand.outcome}` : "";
  return `<div class="hand${active ? " active" : ""}${outcome}" data-hand>
    <div class="cards">${cards}</div>
    <div class="total">${totalLabel(hand.cards)}${hand.fromSplit ? ` · ${hand.bet}` : ""}</div>
    ${result ? `<div class="result">${result}</div>` : ""}
  </div>`;
}

function betStackHtml(seat: Seat, alreadyShown: number): { html: string; chipCount: number } {
  const values = chipsFor(betTotal(seat)).slice(0, MAX_CHIPS_SHOWN);
  const html = values
    .map((value, i) => chipSvg(value, { className: i >= alreadyShown ? "drop-in" : undefined, style: `--i:${i}` }))
    .join("");
  return { html, chipCount: values.length };
}

/** Aposta em jogo no assento: a das mãos (já dobradas/divididas) ou, antes da distribuição, a inicial. */
function betTotal(seat: Seat): number {
  return seat.hands.length > 0 ? seat.hands.reduce((sum, hand) => sum + hand.bet, 0) : seat.bet;
}

function renderDealer(root: HTMLElement, game: Game, before: RenderMemory, queue: AnimationQueue): void {
  const flipped = before.holeHidden && !game.holeHidden;
  const cards = game.dealer
    .map((card, i) => {
      if (i === 1 && game.holeHidden) return cardSvg(null, animationFor(i, before.dealerCards, "deal-in", queue));
      const attrs = i === 1 && flipped ? { className: "flip-in", delay: queue.take() } : animationFor(i, before.dealerCards, "deal-in", queue);
      return cardSvg(card, attrs);
    })
    .join("");
  const total = game.dealer.length > 0 && !game.holeHidden ? `<div class="total">${totalLabel(game.dealer)}</div>` : "";
  required(root, "[data-dealer]").innerHTML = `<div class="cards">${cards}</div>${total}`;
}

function renderSeat(root: HTMLElement, game: Game, seat: Seat, before: SeatMemory | undefined, queue: AnimationQueue): SeatMemory {
  const balance = required(root, `[data-seat="${seat.id}"] .balance`);
  balance.textContent = String(seat.balance);
  balance.setAttribute("aria-label", `saldo de ${seat.name}: ${seat.balance} fichas`);

  const { html, chipCount } = betStackHtml(seat, before?.chips ?? 0);
  const spot = required(root, `[data-bet="${seat.id}"]`);
  required(spot, ".stack").innerHTML = html;
  required(spot, ".amount").textContent = String(betTotal(seat));

  const activeHand = game.humanTurn?.hand;
  required(root, `[data-hands="${seat.id}"]`).innerHTML = seat.hands
    .map((hand, i) => handHtml(hand, hand === activeHand, before?.hands[i] ?? 0, queue))
    .join("");
  return { chips: chipCount, hands: seat.hands.map((hand) => hand.cards.length) };
}

function statusText(game: Game): string {
  switch (game.phase) {
    case "apostas":
      return game.isBroke ? "Você ficou sem fichas" : "Faça sua aposta";
    case "seguro":
      return "Seguro? Paga 2 para 1";
    case "jogadas":
      return game.humanTurn ? "Sua vez, Juca" : "Aguarde...";
    case "fim":
      return "Fim da rodada";
  }
}

function renderStatus(root: HTMLElement, game: Game): void {
  required(root, "[data-status]").textContent = statusText(game);
  required<HTMLElement>(root, "[data-insurance]").hidden = game.phase !== "seguro";
  required<HTMLElement>(root, "[data-reset]").hidden = !game.isBroke;
}

function update(root: HTMLElement, state: RenderState): void {
  const { game, memory: before } = state;
  const queue = new AnimationQueue();
  const after = emptyMemory();
  renderDealer(root, game, before, queue);
  for (const seat of game.seats) after.seats.set(seat.id, renderSeat(root, game, seat, before.seats.get(seat.id), queue));
  renderStatus(root, game);
  after.dealerCards = game.dealer.length;
  after.holeHidden = game.holeHidden;
  state.memory = after;
}

/** Sem imagem do Juca (public/juca.png), mostra a silhueta em vez de uma imagem quebrada. */
function useSilhouetteWhenPortraitMissing(root: HTMLElement): void {
  root.querySelector(".portrait img")?.addEventListener("error", (event) => {
    (event.target as HTMLElement).parentElement!.innerHTML = silhouetteSvg;
  });
}

function bindTable(root: HTMLElement, game: Game): RenderState {
  root.innerHTML = tableMarkup(game);
  for (const seat of game.seats) required(root, `[data-seat="${seat.id}"] .name`).textContent = seat.name;
  useSilhouetteWhenPortraitMissing(root);
  const state: RenderState = { game, memory: emptyMemory() };
  bound.set(root, state);
  game.onChange(() => update(root, state));
  return state;
}

/** Desenha a mesa dentro de `root` e a mantém sincronizada com o estado do jogo. */
export function renderTable(root: HTMLElement, game: Game): void {
  const existing = bound.get(root);
  update(root, existing?.game === game ? existing : bindTable(root, game));
}
