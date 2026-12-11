import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { INITIAL_BALANCE } from "./constants";
import { loadBalance, saveBalance } from "./storage";

function stubStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => data[k] ?? null,
    setItem: (k: string, v: string) => void (data[k] = v),
  });
}

describe("storage", () => {
  beforeEach(() => stubStorage());
  afterEach(() => vi.unstubAllGlobals());

  it("sem valor salvo devolve o saldo inicial", () => expect(loadBalance()).toBe(INITIAL_BALANCE));
  it("faz ida e volta", () => {
    saveBalance(500);
    expect(loadBalance()).toBe(500);
  });
  it.each(["abc", "-5", "0", "12.5", ""])("valor inválido %j devolve o saldo inicial", (raw) => {
    stubStorage({ "blackjack.juca.saldo": raw });
    expect(loadBalance()).toBe(INITIAL_BALANCE);
  });
  it("sem localStorage devolve o saldo inicial e não quebra ao salvar", () => {
    vi.unstubAllGlobals();
    expect(loadBalance()).toBe(INITIAL_BALANCE);
    expect(() => saveBalance(10)).not.toThrow();
  });
  it("getItem que lança erro (armazenamento bloqueado) devolve o saldo inicial", () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new DOMException("bloqueado", "SecurityError");
      },
      setItem: () => undefined,
    });
    expect(loadBalance()).toBe(INITIAL_BALANCE);
  });
});
