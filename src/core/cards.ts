export type Suit = "paus" | "copas" | "espadas" | "ouros";
export type Rank = "A" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K";

export interface Card {
  suit: Suit;
  rank: Rank;
}

/** Fonte de aleatoriedade: devolve n com 0 <= n < 1. Injetável para testes. */
export type Rng = () => number;

export const SUITS: readonly Suit[] = ["paus", "copas", "espadas", "ouros"];
export const RANKS: readonly Rank[] = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];

const RESHUFFLE_THRESHOLD = 0.25;
export const BLACKJACK_TOTAL = 21;
export const ACE_POINTS = 11;
/** Quanto vale a menos um ás que passa de 11 para 1. */
export const ACE_SOFT_PENALTY = 10;
export const TEN_POINTS = 10;

export function cardPoints(rank: Rank): number {
  if (rank === "A") return ACE_POINTS;
  if (rank === "J" || rank === "Q" || rank === "K") return TEN_POINTS;
  return Number(rank);
}

export function handValue(cards: readonly Card[]): { total: number; soft: boolean } {
  let total = 0;
  let softAces = 0;
  for (const { rank } of cards) {
    total += cardPoints(rank);
    if (rank === "A") softAces++;
  }
  while (total > BLACKJACK_TOTAL && softAces > 0) {
    total -= ACE_SOFT_PENALTY;
    softAces--;
  }
  return { total, soft: softAces > 0 };
}

export function isBust(cards: readonly Card[]): boolean {
  return handValue(cards).total > BLACKJACK_TOTAL;
}

/** Mão que não pode mais melhorar: 21 ou estourada. */
export function hasReached21(cards: readonly Card[]): boolean {
  return handValue(cards).total >= BLACKJACK_TOTAL;
}

export function isBlackjack(cards: readonly Card[]): boolean {
  return cards.length === 2 && handValue(cards).total === BLACKJACK_TOTAL;
}

export class Shoe {
  private cards: Card[] = [];
  private readonly size: number;

  constructor(private readonly decks: number, private readonly rng: Rng) {
    this.size = decks * SUITS.length * RANKS.length;
    this.shuffle();
  }

  get remaining(): number {
    return this.cards.length;
  }

  get needsShuffle(): boolean {
    return this.cards.length < this.size * RESHUFFLE_THRESHOLD;
  }

  /** Reconstrói o sapato completo e embaralha (Fisher-Yates). */
  shuffle(): void {
    this.cards = [];
    for (let d = 0; d < this.decks; d++) {
      for (const suit of SUITS) for (const rank of RANKS) this.cards.push({ suit, rank });
    }
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  /**
   * Compra uma carta; se o sapato esvaziou, reembaralha antes.
   * Atenção: o reembaralhamento devolve ao sapato as cartas em jogo. O motor do jogo
   * deve consultar `needsShuffle` apenas entre rodadas.
   */
  draw(): Card {
    if (this.cards.length === 0) this.shuffle();
    return this.cards.pop() as Card;
  }
}
