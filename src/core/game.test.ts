import { describe, expect, it, vi } from "vitest";
import type { Card, Rank } from "./cards";
import { INITIAL_BALANCE } from "./constants";
import { seeded } from "../test-utils";
import { Game, chipsFor, createSeat, type CardSource } from "./game";

const card = (rank: Rank): Card => ({ rank, suit: "paus" });

/** Fonte de cartas com ordem fixa; depois do script, entrega 2s. */
function stacked(...ranks: Rank[]): CardSource & { shuffles: number; needsShuffle: boolean } {
  const queue = [...ranks];
  return {
    shuffles: 0,
    needsShuffle: false,
    draw: () => card(queue.shift() ?? "2"),
    shuffle() {
      this.shuffles++;
    },
  };
}

const solo = (balance = INITIAL_BALANCE) => [createSeat("juca", "Juca", balance, true)];
const juca = (g: Game) => g.seats.find((s) => s.isHuman)!;
const bet = (g: Game, amount: number) => chipsFor(amount).forEach((chip) => g.placeBet(chip));

describe("chipsFor", () => {
  it("decompõe em fichas, maiores primeiro", () => {
    expect(chipsFor(1015)).toEqual([1000, 5, 5, 5]);
    expect(chipsFor(0)).toEqual([]);
  });
});

describe("apostas", () => {
  it("apostar tira do saldo; limpar devolve", () => {
    const g = new Game({ source: stacked(), seats: solo() });
    g.placeBet(100);
    expect([juca(g).balance, juca(g).bet]).toEqual([915, 100]);
    g.clearBet();
    expect([juca(g).balance, juca(g).bet]).toEqual([1015, 0]);
  });
  it("ignora aposta maior que o saldo ou ficha inexistente", () => {
    const g = new Game({ source: stacked(), seats: solo(10) });
    g.placeBet(25);
    g.placeBet(7);
    expect(juca(g).bet).toBe(0);
  });
  it("sem fichas: não aposta, e reset devolve o saldo inicial", () => {
    const g = new Game({ source: stacked(), seats: solo(0) });
    bet(g, 1);
    expect(juca(g).bet).toBe(0);
    expect(g.isBroke).toBe(true);
    g.reset();
    expect(juca(g).balance).toBe(INITIAL_BALANCE);
    expect(g.isBroke).toBe(false);
  });
  it("não distribui sem aposta", () => {
    const g = new Game({ source: stacked(), seats: solo() });
    g.deal();
    expect(g.phase).toBe("apostas");
  });
  it("aposta anterior sem aposta anterior não apaga a aposta atual", () => {
    const g = new Game({ source: stacked(), seats: solo() });
    g.placeBet(25);
    g.repeatBet();
    expect(juca(g).bet).toBe(25);
    expect(juca(g).balance).toBe(INITIAL_BALANCE - 25);
  });
  it("aposta anterior repete a última aposta na rodada seguinte", () => {
    const g = new Game({ source: stacked("10", "9", "9", "8"), seats: solo() });
    g.placeBet(25);
    g.placeBet(5);
    g.deal();
    g.act("manter");
    g.nextRound();
    g.repeatBet();
    expect(juca(g).bet).toBe(30);
  });
});

describe("rodada", () => {
  it("blackjack do jogador paga 3 para 2", () => {
    const g = new Game({ source: stacked("A", "9", "K", "8"), seats: solo() });
    g.placeBet(5);
    g.placeBet(5);
    g.deal();
    expect(g.phase).toBe("fim");
    expect(juca(g).balance).toBe(INITIAL_BALANCE + 15);
  });
  it("blackjack do crupiê com carta 10 aberta encerra a rodada", () => {
    const g = new Game({ source: stacked("9", "K", "8", "A"), seats: solo() });
    bet(g, 10);
    g.deal();
    expect(g.phase).toBe("fim");
    expect(juca(g).balance).toBe(INITIAL_BALANCE - 10);
  });
  it("ás aberto abre fase de seguro; seguro aceito com blackjack do crupiê empata a rodada", () => {
    const g = new Game({ source: stacked("9", "A", "8", "K"), seats: solo() });
    bet(g, 10);
    g.deal();
    expect(g.phase).toBe("seguro");
    g.acceptInsurance();
    expect(g.phase).toBe("fim");
    expect(juca(g).balance).toBe(INITIAL_BALANCE);
  });
  it("seguro recusado sem blackjack do crupiê segue o jogo", () => {
    const g = new Game({ source: stacked("9", "A", "8", "5"), seats: solo() });
    bet(g, 10);
    g.deal();
    g.declineInsurance();
    expect(g.phase).toBe("jogadas");
  });
  it("seguro aceito sem blackjack do crupiê é perdido", () => {
    const g = new Game({ source: stacked("10", "A", "8", "5", "10"), seats: solo() });
    bet(g, 10);
    g.deal();
    g.acceptInsurance();
    expect(juca(g).balance).toBe(INITIAL_BALANCE - 10 - 5);
  });
  it("aposta de 1 ficha não oferece seguro", () => {
    const g = new Game({ source: stacked("9", "A", "8", "5"), seats: solo() });
    bet(g, 1);
    g.deal();
    expect(g.phase).toBe("jogadas");
  });
  it("dobrar paga o dobro", () => {
    const g = new Game({ source: stacked("5", "6", "6", "10", "10", "8"), seats: solo() });
    bet(g, 10);
    g.deal();
    expect(g.availableActions()).toContain("dobrar");
    g.act("dobrar");
    expect(g.phase).toBe("fim");
    expect(juca(g).balance).toBe(INITIAL_BALANCE + 20);
  });
  it("sem saldo para cobrir a aposta, não pode dobrar nem dividir", () => {
    const g = new Game({ source: stacked("8", "6", "8", "10"), seats: solo(15) });
    bet(g, 10);
    g.deal();
    expect(g.availableActions()).not.toContain("dobrar");
    expect(g.availableActions()).not.toContain("dividir");
    g.act("dobrar");
    expect(juca(g).hands[0].bet).toBe(10);
  });
  it("dividir ases dá uma carta a cada mão e encerra as duas", () => {
    const g = new Game({ source: stacked("A", "6", "A", "10", "K", "5", "10"), seats: solo() });
    bet(g, 10);
    g.deal();
    g.act("dividir");
    expect(juca(g).hands).toHaveLength(2);
    expect(g.phase).toBe("fim");
    expect(juca(g).balance).toBe(INITIAL_BALANCE - 20 + 40);
  });
  it("correr só é possível como primeira ação e devolve metade", () => {
    const g = new Game({ source: stacked("10", "6", "6", "10"), seats: solo() });
    bet(g, 10);
    g.deal();
    expect(g.availableActions()).toContain("correr");
    g.act("correr");
    expect(juca(g).balance).toBe(INITIAL_BALANCE - 5);
  });
  it("depois de pedir, correr deixa de estar disponível", () => {
    const g = new Game({ source: stacked("2", "6", "3", "10", "2"), seats: solo() });
    bet(g, 10);
    g.deal();
    g.act("pedir");
    expect(g.availableActions()).not.toContain("correr");
  });
  it("estourar encerra a mão e o crupiê não precisa jogar", () => {
    const g = new Game({ source: stacked("10", "6", "6", "5", "K"), seats: solo() });
    bet(g, 10);
    g.deal();
    g.act("pedir");
    expect(g.phase).toBe("fim");
    expect(g.dealer).toHaveLength(2);
    expect(juca(g).balance).toBe(INITIAL_BALANCE - 10);
  });
});

describe("armazenamento do saldo", () => {
  it("carrega e salva o saldo pelo armazenamento injetado", () => {
    const saved: number[] = [];
    const balanceStore = { load: () => 700, save: (n: number) => void saved.push(n) };
    const g = new Game({ source: stacked(), balanceStore });
    expect(juca(g).balance).toBe(700);
    g.reset();
    expect(saved.at(-1)).toBe(INITIAL_BALANCE);
  });
});

describe("bots e ciclo", () => {
  it("bots apostam 5% do saldo (mínimo 1) e jogam sozinhos", () => {
    const bot = createSeat("bot1", "BOT 1", 1000, false);
    const g = new Game({ source: stacked(), seats: [bot, ...solo()] });
    g.placeBet(5);
    g.deal();
    expect(bot.bet).toBe(50);
    expect(bot.hands[0].done).toBe(true);
  });
  it("bot sem fichas fica fora da rodada", () => {
    const bot = createSeat("bot1", "BOT 1", 0, false);
    const g = new Game({ source: stacked(), seats: [bot, ...solo()] });
    g.placeBet(5);
    g.deal();
    expect(bot.hands).toHaveLength(0);
  });
  it("nextRound reembaralha só entre rodadas, quando o sapato pede", () => {
    const source = stacked("10", "9", "9", "8");
    const g = new Game({ source, seats: solo() });
    g.placeBet(5);
    g.deal();
    g.act("manter");
    source.needsShuffle = true;
    expect(source.shuffles).toBe(0);
    g.nextRound();
    expect(source.shuffles).toBe(1);
    expect(g.phase).toBe("apostas");
  });
  it("onChange é chamado quando o estado muda", () => {
    const g = new Game({ source: stacked(), seats: solo() });
    const cb = vi.fn();
    g.onChange(cb);
    g.placeBet(5);
    expect(cb).toHaveBeenCalled();
  });
  it("o saldo de Juca nunca fica negativo ou fracionário numa sequência de rodadas", () => {
    const g = new Game({ rng: seeded(42), seats: solo(37) });
    for (let i = 0; i < 50 && !g.isBroke; i++) {
      g.placeBet(5);
      g.deal();
      while (g.phase === "seguro" || g.phase === "jogadas") {
        if (g.phase === "seguro") g.acceptInsurance();
        else g.act(g.availableActions().includes("dobrar") ? "dobrar" : "manter");
      }
      expect(Number.isInteger(juca(g).balance) && juca(g).balance >= 0).toBe(true);
      g.nextRound();
    }
  });
});
