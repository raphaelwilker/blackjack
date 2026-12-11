import { cardPoints, handValue, isBlackjack, type Card } from "./cards";

export type Outcome = "blackjack" | "win" | "push" | "lose" | "surrender";

export interface CompareOptions {
  /** Mão originada de uma divisão: 21 em duas cartas não conta como blackjack. */
  fromSplit: boolean;
  surrendered: boolean;
}

const DEALER_STAND_TOTAL = 17;
const BUST_TOTAL = 21;
const BLACKJACK_RETURN = 2.5;
const INSURANCE_RETURN = 3;

/** Crupiê pede em 16 ou menos e mantém em qualquer 17 (inclusive soft 17). */
export function dealerShouldHit(cards: readonly Card[]): boolean {
  return handValue(cards).total < DEALER_STAND_TOTAL;
}

export function compare(player: readonly Card[], dealer: readonly Card[], opts: CompareOptions): Outcome {
  if (opts.surrendered) return "surrender";

  const playerTotal = handValue(player).total;
  if (playerTotal > BUST_TOTAL) return "lose";

  const playerBlackjack = !opts.fromSplit && isBlackjack(player);
  const dealerBlackjack = isBlackjack(dealer);
  if (playerBlackjack && dealerBlackjack) return "push";
  if (playerBlackjack) return "blackjack";
  if (dealerBlackjack) return "lose";

  const dealerTotal = handValue(dealer).total;
  if (dealerTotal > BUST_TOTAL || playerTotal > dealerTotal) return "win";
  return playerTotal === dealerTotal ? "push" : "lose";
}

/** Retorno total ao jogador, aposta incluída, sempre em fichas inteiras (arredonda para baixo). */
export function payout(outcome: Outcome, bet: number): number {
  switch (outcome) {
    case "blackjack":
      return Math.floor(bet * BLACKJACK_RETURN);
    case "win":
      return bet * 2;
    case "push":
      return bet;
    case "surrender":
      return Math.floor(bet / 2);
    case "lose":
      return 0;
  }
}

/** Custo do seguro: metade da aposta, em fichas inteiras. Zero significa que o seguro não pode ser oferecido. */
export function insuranceCost(bet: number): number {
  return Math.floor(bet / 2);
}

/** Seguro paga 2 para 1: devolve a aposta do seguro mais o dobro dela. */
export function insurancePayout(dealerHasBlackjack: boolean, insuranceBet: number): number {
  return dealerHasBlackjack ? insuranceBet * INSURANCE_RETURN : 0;
}

export function canSplit(cards: readonly Card[]): boolean {
  return cards.length === 2 && cardPoints(cards[0].rank) === cardPoints(cards[1].rank);
}

export function canDouble(cards: readonly Card[]): boolean {
  return cards.length === 2;
}
