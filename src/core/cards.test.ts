import { describe, expect, it } from "vitest";
import { Shoe, cardPoints, handValue, isBlackjack, type Card, type Rank, type Suit } from "./cards";

const c = (rank: Rank, suit: Suit = "paus"): Card => ({ rank, suit });
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe("handValue", () => {
  it("A,A,9 vale 21 soft", () => {
    expect(handValue([c("A"), c("A"), c("9")])).toEqual({ total: 21, soft: true });
  });
  it("A,A,9,K vale 21 hard", () => {
    expect(handValue([c("A"), c("A"), c("9"), c("K")])).toEqual({ total: 21, soft: false });
  });
  it("K,Q,5 estoura com 25", () => {
    expect(handValue([c("K"), c("Q"), c("5")]).total).toBe(25);
  });
  it("mão vazia vale 0", () => {
    expect(handValue([])).toEqual({ total: 0, soft: false });
  });
  it("A,A,A,K vale 13 hard", () => {
    expect(handValue([c("A"), c("A"), c("A"), c("K")])).toEqual({ total: 13, soft: false });
  });
  it("A,6 vale 17 soft", () => {
    expect(handValue([c("A"), c("6")])).toEqual({ total: 17, soft: true });
  });
});

describe("isBlackjack e cardPoints", () => {
  it("A,K é blackjack", () => expect(isBlackjack([c("A"), c("K")])).toBe(true));
  it("7,7,7 não é blackjack", () => expect(isBlackjack([c("7"), c("7"), c("7")])).toBe(false));
  it("figuras valem 10 e A vale 11", () => {
    expect(cardPoints("Q")).toBe(10);
    expect(cardPoints("A")).toBe(11);
    expect(cardPoints("7")).toBe(7);
  });
});

describe("Shoe", () => {
  it("6 baralhos têm 312 cartas, 6 de cada rank/naipe", () => {
    const shoe = new Shoe(6, seeded(1));
    expect(shoe.remaining).toBe(312);
    const seen = new Map<string, number>();
    for (let i = 0; i < 312; i++) {
      const card = shoe.draw();
      const key = `${card.rank}-${card.suit}`;
      seen.set(key, (seen.get(key) ?? 0) + 1);
    }
    expect(seen.size).toBe(52);
    expect([...seen.values()].every((n) => n === 6)).toBe(true);
  });
  it("comprar uma carta além do fim reembaralha sem erro", () => {
    const shoe = new Shoe(6, seeded(2));
    for (let i = 0; i < 312; i++) shoe.draw();
    expect(() => shoe.draw()).not.toThrow();
    expect(shoe.remaining).toBe(311);
  });
  it("needsShuffle fica verdadeiro com menos de 25% restando", () => {
    const shoe = new Shoe(1, seeded(3));
    for (let i = 0; i < 39; i++) shoe.draw();
    expect(shoe.needsShuffle).toBe(false);
    shoe.draw();
    expect(shoe.needsShuffle).toBe(true);
  });
  it("mesma seed produz a mesma ordem", () => {
    const a = new Shoe(1, seeded(7));
    const b = new Shoe(1, seeded(7));
    expect([a.draw(), a.draw(), a.draw()]).toEqual([b.draw(), b.draw(), b.draw()]);
  });
  it("seeds diferentes produzem ordens diferentes", () => {
    const a = new Shoe(1, seeded(7));
    const b = new Shoe(1, seeded(8));
    const take = (s: Shoe) => Array.from({ length: 10 }, () => s.draw());
    expect(take(a)).not.toEqual(take(b));
  });
  it("needsShuffle é falso logo após criar", () => {
    expect(new Shoe(6, seeded(4)).needsShuffle).toBe(false);
  });
  it.each([0, 0.999999])("rng extremo %s mantém o sapato completo", (value) => {
    const shoe = new Shoe(1, () => value);
    const keys = new Set(Array.from({ length: 52 }, () => shoe.draw()).map((x) => `${x.rank}-${x.suit}`));
    expect(keys.size).toBe(52);
  });
  it("sapato reembaralhado após esvaziar está completo", () => {
    const shoe = new Shoe(1, seeded(5));
    for (let i = 0; i < 52; i++) shoe.draw();
    const keys = new Set(Array.from({ length: 52 }, () => shoe.draw()).map((x) => `${x.rank}-${x.suit}`));
    expect(keys.size).toBe(52);
  });
});
