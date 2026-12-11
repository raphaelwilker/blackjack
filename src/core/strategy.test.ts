import { describe, expect, it } from "vitest";
import type { Card, Rank } from "./cards";
import { basicStrategy } from "./strategy";

const h = (...ranks: Rank[]): Card[] => ranks.map((rank) => ({ rank, suit: "paus" as const }));
const up = (rank: Rank): Card => ({ rank, suit: "ouros" });

describe("basicStrategy", () => {
  it("16 contra 10 pede", () => expect(basicStrategy(h("10", "6"), up("10"), true, false)).toBe("pedir"));
  it("11 contra 6 dobra se puder", () => expect(basicStrategy(h("5", "6"), up("6"), true, false)).toBe("dobrar"));
  it("11 contra 6 pede se não puder dobrar", () => expect(basicStrategy(h("5", "6"), up("6"), false, false)).toBe("pedir"));
  it("par de 8 divide", () => expect(basicStrategy(h("8", "8"), up("10"), true, true)).toBe("dividir"));
  it("par de ases divide", () => expect(basicStrategy(h("A", "A"), up("6"), true, true)).toBe("dividir"));
  it("par de 10 mantém", () => expect(basicStrategy(h("10", "K"), up("6"), true, true)).toBe("manter"));
  it("17 mantém", () => expect(basicStrategy(h("10", "7"), up("10"), true, false)).toBe("manter"));
  it("12 contra 2 pede, contra 4 mantém", () => {
    expect(basicStrategy(h("10", "2"), up("2"), true, false)).toBe("pedir");
    expect(basicStrategy(h("10", "2"), up("4"), true, false)).toBe("manter");
  });
  it("A,6 (soft 17) contra 6 dobra; sem dobrar, pede", () => {
    expect(basicStrategy(h("A", "6"), up("6"), true, false)).toBe("dobrar");
    expect(basicStrategy(h("A", "6"), up("6"), false, false)).toBe("pedir");
  });
  it("A,7 (soft 18) contra 6 dobra; sem dobrar, mantém; contra 10 pede", () => {
    expect(basicStrategy(h("A", "7"), up("6"), true, false)).toBe("dobrar");
    expect(basicStrategy(h("A", "7"), up("6"), false, false)).toBe("manter");
    expect(basicStrategy(h("A", "7"), up("10"), true, false)).toBe("pedir");
  });
  it("nunca devolve correr", () => {
    expect(basicStrategy(h("10", "6"), up("10"), true, false)).not.toBe("correr");
  });
});
