import { ACE_POINTS, cardPoints, handValue, type Card } from "./cards";

export type Action = "pedir" | "manter" | "dobrar" | "dividir" | "correr";

const inRange = (value: number, low: number, high: number) => value >= low && value <= high;

function shouldSplit(pairPoints: number, dealerPoints: number): boolean {
  switch (pairPoints) {
    case ACE_POINTS:
    case 8:
      return true;
    case 9:
      return dealerPoints !== 7 && dealerPoints <= 9;
    case 7:
      return dealerPoints <= 7;
    case 6:
      return dealerPoints <= 6;
    case 4:
      return inRange(dealerPoints, 5, 6);
    case 3:
    case 2:
      return dealerPoints <= 7;
    default:
      return false;
  }
}

function softAction(total: number, dealer: number, doubleAllowed: boolean): Action {
  const doubleOr = (fallback: Action): Action => (doubleAllowed ? "dobrar" : fallback);
  if (total >= 19) return "manter";
  if (total === 18) {
    if (inRange(dealer, 3, 6)) return doubleOr("manter");
    return dealer === 2 || dealer === 7 || dealer === 8 ? "manter" : "pedir";
  }
  if (total === 17) return inRange(dealer, 3, 6) ? doubleOr("pedir") : "pedir";
  if (total >= 15) return inRange(dealer, 4, 6) ? doubleOr("pedir") : "pedir";
  return inRange(dealer, 5, 6) ? doubleOr("pedir") : "pedir";
}

function hardAction(total: number, dealer: number, doubleAllowed: boolean): Action {
  if (total >= 17) return "manter";
  if (total >= 13) return dealer <= 6 ? "manter" : "pedir";
  if (total === 12) return inRange(dealer, 4, 6) ? "manter" : "pedir";
  if (total === 11) return doubleAllowed && dealer <= 10 ? "dobrar" : "pedir";
  if (total === 10) return doubleAllowed && inRange(dealer, 2, 9) ? "dobrar" : "pedir";
  if (total === 9) return doubleAllowed && inRange(dealer, 3, 6) ? "dobrar" : "pedir";
  return "pedir";
}

/** Estratégia básica (6 baralhos, crupiê mantém em 17). Nunca sugere "correr" nem seguro. */
export function basicStrategy(hand: readonly Card[], dealerUp: Card, doubleAllowed: boolean, splitAllowed: boolean): Action {
  const dealer = cardPoints(dealerUp.rank);
  if (splitAllowed && shouldSplit(cardPoints(hand[0].rank), dealer)) return "dividir";
  const { total, soft } = handValue(hand);
  return soft ? softAction(total, dealer, doubleAllowed) : hardAction(total, dealer, doubleAllowed);
}
