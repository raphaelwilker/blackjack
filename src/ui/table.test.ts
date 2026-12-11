// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import type { Card, Rank } from "../core/cards";
import { seeded } from "../test-utils";
import { Game, createSeat, type CardSource } from "../core/game";
import { cardSvg } from "../theme/cards";
import { chipSvg } from "../theme/chips";
import { renderTable } from "./table";

const fives = (): CardSource => ({
  needsShuffle: false,
  shuffle: () => undefined,
  draw: (): Card => ({ rank: "5" as Rank, suit: "paus" }),
});

let root: HTMLElement;
beforeEach(() => {
  localStorage.clear();
  root = document.createElement("div");
  document.body.replaceChildren(root);
});

describe("renderTable", () => {
  it("mostra os 5 assentos com nomes e saldos, Juca no centro", () => {
    renderTable(root, new Game({ rng: seeded(1) }));
    const seats = [...root.querySelectorAll<HTMLElement>("[data-seat]")];
    expect(seats.map((s) => s.querySelector(".name")?.textContent)).toEqual(["BOT 5", "BOT 4", "Juca", "BOT 2", "BOT 1"]);
    expect(seats.map((s) => s.querySelector(".balance")?.textContent)).toEqual(["1152", "1004", "1015", "871", "971"]);
  });

  it("escreve as regras na mesa", () => {
    renderTable(root, new Game({ rng: seeded(1) }));
    const text = root.textContent ?? "";
    expect(text).toContain("blackjack paga 3 para 2");
    expect(text).toContain("seguro paga 2 para 1");
    expect(text).toContain("crupiê deverá manter em 17 e pedir em 16");
  });

  it("mostra a bandeja do crupiê e as 7 fichas de aposta", () => {
    renderTable(root, new Game({ rng: seeded(1) }));
    expect(root.querySelectorAll("[data-tray] .chip")).toHaveLength(7);
    const values = [...root.querySelectorAll<HTMLElement>("[data-chip]")].map((el) => el.dataset.chip);
    expect(values).toEqual(["1", "5", "25", "100", "500", "1000", "5000"]);
  });

  it("tem os botões de aposta e de jogada com os rótulos do original", () => {
    renderTable(root, new Game({ rng: seeded(1) }));
    const labels = [...root.querySelectorAll<HTMLElement>("[data-action]")].map(
      (b) => (b.querySelector(".label") ?? b).textContent?.trim(),
    );
    for (const label of ["apostar", "aposta anterior", "próxima rodada", "pedir", "dobrar", "manter", "correr", "dividir"]) {
      expect(labels).toContain(label);
    }
  });

  it("depois de distribuir, mostra cartas e esconde a carta virada do crupiê", () => {
    const game = new Game({ source: fives() });
    renderTable(root, game);
    game.placeBet(5);
    game.deal();
    expect(root.querySelectorAll("[data-dealer] .card")).toHaveLength(2);
    expect(root.querySelectorAll("[data-dealer] .card.back")).toHaveLength(1);
    expect(root.querySelectorAll('[data-hands="juca"] .card')).toHaveLength(2);
    expect(root.querySelector("[data-status]")?.textContent).toContain("Sua vez");
    expect(root.querySelector('[data-bet="juca"] .amount')?.textContent).toBe("5");
  });

  it("destaca a mão ativa do Juca e mostra a aposta dos bots", () => {
    const game = new Game({ source: fives() });
    renderTable(root, game);
    game.placeBet(5);
    game.deal();
    expect(root.querySelectorAll('[data-hands="juca"] .hand.active')).toHaveLength(1);
    expect(root.querySelector('[data-bet="bot5"] .amount')?.textContent).toBe("116"); // aposta de 58 (5% de 1152) dobrada pelo bot
  });

  it("mostra os botões de seguro só na fase de seguro", () => {
    const source = ["9", "A", "8", "5"].map((rank): Card => ({ rank: rank as Rank, suit: "paus" }));
    const game = new Game({
      seats: [createSeat("juca", "Juca", 1015, true)],
      source: { needsShuffle: false, shuffle: () => undefined, draw: () => source.shift() ?? source[0] },
    });
    renderTable(root, game);
    const insurance = root.querySelector<HTMLElement>("[data-insurance]")!;
    expect(insurance.hidden).toBe(true);
    game.placeBet(25);
    game.deal();
    expect(insurance.hidden).toBe(false);
    game.declineInsurance();
    expect(insurance.hidden).toBe(true);
  });

  it("sem fichas, mostra o botão de reiniciar", () => {
    renderTable(root, new Game({ seats: [createSeat("juca", "Juca", 0, true)] }));
    expect(root.querySelector<HTMLElement>("[data-reset]")?.hidden).toBe(false);
  });

  it("nomes de assento são texto, nunca HTML, e assentos desconhecidos não quebram", () => {
    const seats = [createSeat("zed", "<img src=x onerror=alert(1)>", 100, true)];
    renderTable(root, new Game({ seats }));
    expect(root.querySelector("[data-seat] .name img")).toBeNull();
    expect(root.querySelector("[data-seat] .name")?.textContent).toBe("<img src=x onerror=alert(1)>");
  });

  it("chamar renderTable de novo no mesmo elemento não duplica a mesa", () => {
    const game = new Game({ rng: seeded(1) });
    renderTable(root, game);
    renderTable(root, game);
    expect(root.querySelectorAll("[data-seat]")).toHaveLength(5);
  });
});

describe("tema", () => {
  it("chipSvg mostra 1k e 5k como rótulo", () => {
    expect(chipSvg(1000)).toContain(">1k<");
    expect(chipSvg(5000)).toContain(">5k<");
    expect(chipSvg(25)).toContain(">25<");
  });
  it("cardSvg mostra rank e naipe; null é o verso", () => {
    expect(cardSvg({ rank: "A", suit: "espadas" })).toContain("♠");
    expect(cardSvg({ rank: "10", suit: "copas" })).toContain(">10<");
    expect(cardSvg(null)).toContain("back");
  });
});
