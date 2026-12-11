import { Shoe, handValue, isBlackjack, type Card, type Rng } from "./cards";
import {
  BOT_BET_FRACTION,
  CHIP_VALUES,
  INITIAL_BALANCE,
  MAX_HANDS_PER_SEAT,
  SEAT_TEMPLATES,
  SHOE_DECKS,
} from "./constants";
import {
  canDouble,
  canSplit,
  compare,
  dealerShouldHit,
  insuranceCost,
  insurancePayout,
  payout,
  type Outcome,
} from "./rules";
import { loadBalance, saveBalance } from "./storage";
import { basicStrategy, type Action } from "./strategy";

export type { Action } from "./strategy";
export type Phase = "apostas" | "seguro" | "jogadas" | "crupie" | "fim";

export interface HandState {
  cards: Card[];
  bet: number;
  fromSplit: boolean;
  splitAces: boolean;
  done: boolean;
  surrendered: boolean;
  outcome?: Outcome;
}

export interface Seat {
  id: string;
  name: string;
  isHuman: boolean;
  /** Fichas livres: o valor apostado já foi descontado daqui. */
  balance: number;
  /** Aposta inicial da rodada (as mãos guardam as apostas finais após dobrar/dividir). */
  bet: number;
  insurance: number;
  hands: HandState[];
}

/** Fonte de cartas: o `Shoe` real ou uma sequência fixa nos testes. */
export interface CardSource {
  draw(): Card;
  readonly needsShuffle: boolean;
  shuffle(): void;
}

export interface GameOptions {
  rng?: Rng;
  source?: CardSource;
  seats?: Seat[];
}

export function createSeat(id: string, name: string, balance: number, isHuman: boolean): Seat {
  return { id, name, isHuman, balance, bet: 0, insurance: 0, hands: [] };
}

/** Decompõe um valor em fichas, das maiores para as menores. */
export function chipsFor(amount: number): number[] {
  const chips: number[] = [];
  let rest = amount;
  for (const value of [...CHIP_VALUES].reverse()) {
    while (rest >= value) {
      chips.push(value);
      rest -= value;
    }
  }
  return chips;
}

function newHand(cards: Card[], bet: number, fromSplit = false, splitAces = false): HandState {
  return { cards, bet, fromSplit, splitAces, done: false, surrendered: false };
}

function isNatural(hand: HandState): boolean {
  return !hand.fromSplit && isBlackjack(hand.cards);
}

export class Game {
  phase: Phase = "apostas";
  dealer: Card[] = [];
  holeHidden = true;
  readonly seats: Seat[];

  private readonly source: CardSource;
  private readonly startBalances: Map<string, number>;
  private lastBet = 0;
  private listeners: Array<() => void> = [];

  constructor(options: GameOptions = {}) {
    this.source = options.source ?? new Shoe(SHOE_DECKS, options.rng ?? Math.random);
    this.seats =
      options.seats ??
      SEAT_TEMPLATES.map((t) => createSeat(t.id, t.name, t.isHuman ? loadBalance() : t.balance, t.isHuman));
    this.startBalances = new Map(this.seats.map((s) => [s.id, s.isHuman ? INITIAL_BALANCE : s.balance]));
  }

  get human(): Seat {
    return this.seats.find((s) => s.isHuman) as Seat;
  }

  get hasPreviousBet(): boolean {
    return this.lastBet > 0;
  }

  get isBroke(): boolean {
    return this.phase === "apostas" && this.human.balance === 0 && this.human.bet === 0;
  }

  /** Mão que aguarda decisão do jogador humano, se for a vez dele. */
  get humanTurn(): { seat: Seat; hand: HandState } | null {
    const current = this.findCurrent();
    return this.phase === "jogadas" && current?.seat.isHuman ? current : null;
  }

  onChange(callback: () => void): void {
    this.listeners.push(callback);
  }

  private emit(): void {
    this.listeners.forEach((cb) => cb());
  }

  // ---- Apostas ----

  placeBet(chip: number): void {
    const human = this.human;
    if (this.phase !== "apostas" || !(CHIP_VALUES as readonly number[]).includes(chip) || chip > human.balance) return;
    human.balance -= chip;
    human.bet += chip;
    this.emit();
  }

  clearBet(): void {
    if (this.phase !== "apostas") return;
    this.refundBet();
    this.emit();
  }

  repeatBet(): void {
    if (this.phase !== "apostas" || this.lastBet === 0) return;
    this.refundBet();
    const human = this.human;
    const amount = Math.min(this.lastBet, human.balance);
    human.balance -= amount;
    human.bet = amount;
    this.emit();
  }

  private refundBet(): void {
    const human = this.human;
    human.balance += human.bet;
    human.bet = 0;
  }

  // ---- Distribuição ----

  deal(): void {
    if (this.phase !== "apostas" || this.human.bet === 0) return;
    this.lastBet = this.human.bet;
    const playing = this.seats.filter((seat) => this.placeBotBet(seat));
    for (const seat of playing) seat.hands = [newHand([], seat.bet)];
    for (let round = 0; round < 2; round++) {
      for (const seat of playing) seat.hands[0].cards.push(this.source.draw());
      this.dealer.push(this.source.draw());
    }
    this.holeHidden = true;
    this.afterDeal();
  }

  /** Bots apostam 5% do saldo (mínimo 1). Devolve se o assento joga a rodada. */
  private placeBotBet(seat: Seat): boolean {
    if (!seat.isHuman) {
      const bet = Math.min(seat.balance, Math.max(1, Math.round(seat.balance * BOT_BET_FRACTION)));
      seat.balance -= bet;
      seat.bet = bet;
    }
    return seat.bet > 0;
  }

  private afterDeal(): void {
    const upCard = this.dealer[0];
    if (upCard.rank === "A" && insuranceCost(this.human.bet) >= 1) {
      this.phase = "seguro";
      this.emit();
      return;
    }
    if (handValue([upCard]).total >= 10) this.peek();
    else this.startPlayerTurns();
  }

  takeInsurance(accept: boolean): void {
    if (this.phase !== "seguro") return;
    const human = this.human;
    const cost = insuranceCost(human.bet);
    if (accept && cost <= human.balance) {
      human.balance -= cost;
      human.insurance = cost;
    }
    this.peek();
  }

  /** O crupiê confere o blackjack antes de qualquer jogada. */
  private peek(): void {
    if (isBlackjack(this.dealer)) this.settle();
    else this.startPlayerTurns();
  }

  // ---- Jogadas ----

  private startPlayerTurns(): void {
    this.phase = "jogadas";
    for (const seat of this.seats) for (const hand of seat.hands) hand.done = isNatural(hand);
    this.advance();
  }

  private findCurrent(): { seat: Seat; hand: HandState } | null {
    for (const seat of this.seats) {
      const hand = seat.hands.find((h) => !h.done);
      if (hand) return { seat, hand };
    }
    return null;
  }

  private advance(): void {
    for (let current = this.findCurrent(); current; current = this.findCurrent()) {
      if (current.seat.isHuman) {
        this.emit();
        return;
      }
      this.playBot(current.seat, current.hand);
    }
    this.dealerTurn();
  }

  private playBot(seat: Seat, hand: HandState): void {
    const available = this.actionsFor(seat, hand);
    let action = basicStrategy(hand.cards, this.dealer[0], available.includes("dobrar"), available.includes("dividir"));
    if (!available.includes(action)) action = action === "dobrar" ? "pedir" : "manter";
    this.apply(seat, hand, action);
  }

  private actionsFor(seat: Seat, hand: HandState): Action[] {
    if (hand.done) return [];
    const affordable = seat.balance >= hand.bet;
    const firstDecision = seat.hands.length === 1 && !hand.fromSplit && hand.cards.length === 2;
    const actions: Action[] = ["pedir"];
    if (affordable && canDouble(hand.cards)) actions.push("dobrar");
    actions.push("manter");
    if (seat.isHuman && firstDecision) actions.push("correr");
    if (affordable && canSplit(hand.cards) && seat.hands.length < MAX_HANDS_PER_SEAT) actions.push("dividir");
    return actions;
  }

  availableActions(): Action[] {
    const turn = this.humanTurn;
    return turn ? this.actionsFor(turn.seat, turn.hand) : [];
  }

  act(action: Action): void {
    const turn = this.humanTurn;
    if (!turn || !this.actionsFor(turn.seat, turn.hand).includes(action)) return;
    this.apply(turn.seat, turn.hand, action);
    this.advance();
  }

  private apply(seat: Seat, hand: HandState, action: Action): void {
    switch (action) {
      case "pedir":
        this.hit(hand);
        break;
      case "manter":
        hand.done = true;
        break;
      case "dobrar":
        seat.balance -= hand.bet;
        hand.bet *= 2;
        hand.cards.push(this.source.draw());
        hand.done = true;
        break;
      case "correr":
        hand.surrendered = true;
        hand.done = true;
        break;
      case "dividir":
        this.split(seat, hand);
        break;
    }
  }

  private hit(hand: HandState): void {
    hand.cards.push(this.source.draw());
    if (handValue(hand.cards).total >= 21) hand.done = true;
  }

  private split(seat: Seat, hand: HandState): void {
    const [first, second] = hand.cards;
    const aces = first.rank === "A";
    seat.balance -= hand.bet;
    hand.cards = [first];
    hand.fromSplit = true;
    hand.splitAces = aces;
    const sibling = newHand([second], hand.bet, true, aces);
    seat.hands.splice(seat.hands.indexOf(hand) + 1, 0, sibling);
    for (const h of [hand, sibling]) {
      h.cards.push(this.source.draw());
      h.done = h.splitAces || handValue(h.cards).total >= 21;
    }
  }

  // ---- Crupiê e acerto ----

  private dealerTurn(): void {
    this.phase = "crupie";
    this.holeHidden = false;
    const needsDealer = this.seats.some((seat) =>
      seat.hands.some((h) => !h.surrendered && !isNatural(h) && handValue(h.cards).total <= 21),
    );
    while (needsDealer && dealerShouldHit(this.dealer)) this.dealer.push(this.source.draw());
    this.settle();
  }

  private settle(): void {
    this.holeHidden = false;
    const dealerBlackjack = isBlackjack(this.dealer);
    for (const seat of this.seats) {
      for (const hand of seat.hands) {
        hand.outcome = compare(hand.cards, this.dealer, { fromSplit: hand.fromSplit, surrendered: hand.surrendered });
        seat.balance += payout(hand.outcome, hand.bet);
      }
      seat.balance += insurancePayout(dealerBlackjack, seat.insurance);
    }
    this.phase = "fim";
    saveBalance(this.human.balance);
    this.emit();
  }

  // ---- Ciclo ----

  nextRound(): void {
    if (this.phase !== "fim") return;
    for (const seat of this.seats) Object.assign(seat, { hands: [], bet: 0, insurance: 0 });
    this.dealer = [];
    this.holeHidden = true;
    if (this.source.needsShuffle) this.source.shuffle();
    this.phase = "apostas";
    this.emit();
  }

  /** Recomeça do zero: saldos iniciais, mesa limpa. */
  reset(): void {
    for (const seat of this.seats) {
      Object.assign(seat, { hands: [], bet: 0, insurance: 0, balance: this.startBalances.get(seat.id) });
    }
    this.dealer = [];
    this.holeHidden = true;
    this.lastBet = 0;
    this.phase = "apostas";
    saveBalance(this.human.balance);
    this.emit();
  }
}
