import { describe, expect, it } from "vitest";
import type { Card, Rank } from "./cards";
import { canDouble, canSplit, compare, dealerShouldHit, insuranceCost, insurancePayout, payout } from "./rules";

const h = (...ranks: Rank[]): Card[] => ranks.map((rank) => ({ rank, suit: "paus" as const }));
const normal = { fromSplit: false, surrendered: false };

describe("dealerShouldHit", () => {
  it("mantém em 17 soft", () => expect(dealerShouldHit(h("A", "6"))).toBe(false));
  it("mantém em 17 hard", () => expect(dealerShouldHit(h("10", "7"))).toBe(false));
  it("pede em 16", () => expect(dealerShouldHit(h("10", "6"))).toBe(true));
});

describe("compare", () => {
  it("blackjack do jogador contra 21 de 3 cartas", () => {
    expect(compare(h("A", "K"), h("7", "7", "7"), normal)).toBe("blackjack");
  });
  it("21 em mão dividida vale win, não blackjack", () => {
    expect(compare(h("A", "K"), h("10", "8"), { fromSplit: true, surrendered: false })).toBe("win");
  });
  it("ambos blackjack empatam", () => {
    expect(compare(h("A", "K"), h("A", "Q"), normal)).toBe("push");
  });
  it("jogador estoura perde mesmo se crupiê estoura", () => {
    expect(compare(h("10", "9", "5"), h("10", "6", "9"), normal)).toBe("lose");
  });
  it("crupiê estoura e jogador ganha", () => {
    expect(compare(h("10", "8"), h("10", "6", "9"), normal)).toBe("win");
  });
  it("mesmo total empata", () => {
    expect(compare(h("10", "8"), h("9", "9"), normal)).toBe("push");
  });
  it("blackjack do crupiê vence 21 de 3 cartas do jogador", () => {
    expect(compare(h("7", "7", "7"), h("A", "K"), normal)).toBe("lose");
  });
  it("desistência", () => {
    expect(compare(h("10", "6"), h("10", "9"), { fromSplit: false, surrendered: true })).toBe("surrender");
  });
});

describe("payout", () => {
  it.each([
    ["blackjack", 10, 25],
    ["win", 10, 20],
    ["push", 10, 10],
    ["lose", 10, 0],
    ["surrender", 6, 3],
  ] as const)("%s com aposta %i devolve %f", (outcome, bet, expected) => {
    expect(payout(outcome, bet)).toBe(expected);
  });
  it("arredonda para baixo em fichas inteiras com apostas ímpares", () => {
    expect(payout("blackjack", 5)).toBe(12);
    expect(payout("blackjack", 1)).toBe(2);
    expect(payout("surrender", 5)).toBe(2);
    expect(Number.isInteger(payout("surrender", 1))).toBe(true);
  });
});

describe("insurancePayout", () => {
  it("paga 2 para 1 (devolve 3x) com blackjack do crupiê", () => {
    expect(insurancePayout(true, 5)).toBe(15);
  });
  it("perde sem blackjack do crupiê", () => {
    expect(insurancePayout(false, 5)).toBe(0);
  });
});

describe("insuranceCost", () => {
  it("custa metade da aposta, arredondada para baixo", () => {
    expect(insuranceCost(10)).toBe(5);
    expect(insuranceCost(5)).toBe(2);
    expect(insuranceCost(1)).toBe(0);
  });
});

describe("casos extras de compare", () => {
  it("21 de mão dividida contra 21 de 3 cartas empata", () => {
    expect(compare(h("A", "K"), h("7", "7", "7"), { fromSplit: true, surrendered: false })).toBe("push");
  });
  it("21 de mão dividida perde para blackjack do crupiê", () => {
    expect(compare(h("A", "K"), h("A", "Q"), { fromSplit: true, surrendered: false })).toBe("lose");
  });
  it("desistência vale mesmo com mão estourada", () => {
    expect(compare(h("10", "9", "5"), h("10", "9"), { fromSplit: false, surrendered: true })).toBe("surrender");
  });
});

describe("canSplit / canDouble", () => {
  it("divide A,A", () => expect(canSplit(h("A", "A"))).toBe(true));
  it("divide cartas de mesmo valor (K,Q)", () => expect(canSplit(h("K", "Q"))).toBe(true));
  it("não divide valores diferentes", () => expect(canSplit(h("K", "9"))).toBe(false));
  it("não divide com 3 cartas", () => expect(canSplit(h("8", "8", "2"))).toBe(false));
  it("dobra só com 2 cartas", () => {
    expect(canDouble(h("5", "6"))).toBe(true);
    expect(canDouble(h("5", "3", "3"))).toBe(false);
  });
});
