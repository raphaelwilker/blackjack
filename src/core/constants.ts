/** Valores das fichas da mesa, do menor para o maior. */
export const CHIP_VALUES = [1, 5, 25, 100, 500, 1000, 5000] as const;

export const INITIAL_BALANCE = 1015;
export const MAX_HANDS_PER_SEAT = 4;
export const BOT_BET_FRACTION = 0.05;
export const SHOE_DECKS = 6;

/** Regras impressas na mesa e repetidas na janela de ajuda. */
export const TABLE_RULES = [
  "blackjack paga 3 para 2",
  "seguro paga 2 para 1",
  "crupiê deverá manter em 17 e pedir em 16",
] as const;

export interface SeatTemplate {
  id: string;
  name: string;
  balance: number;
  isHuman: boolean;
}

/** Assentos da esquerda para a direita, como no jogo original: Juca ocupa o assento 3 (não há BOT 3). */
export const SEAT_TEMPLATES: readonly SeatTemplate[] = [
  { id: "bot5", name: "BOT 5", balance: 1152, isHuman: false },
  { id: "bot4", name: "BOT 4", balance: 1004, isHuman: false },
  { id: "juca", name: "Juca", balance: INITIAL_BALANCE, isHuman: true },
  { id: "bot2", name: "BOT 2", balance: 871, isHuman: false },
  { id: "bot1", name: "BOT 1", balance: 971, isHuman: false },
];
