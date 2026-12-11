// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Card, Rank } from "../core/cards";
import { Game, createSeat, type CardSource } from "../core/game";
import { createSound, type Sound, type SoundName } from "./sound";
import { bindControls } from "./controls";
import { renderTable } from "./table";

const queue = (...ranks: Rank[]): CardSource => {
  const cards = ranks.map((rank): Card => ({ rank, suit: "paus" }));
  return { needsShuffle: false, shuffle: () => undefined, draw: () => cards.shift() ?? { rank: "2", suit: "paus" } };
};
const solo = (balance = 1015) => [createSeat("juca", "Juca", balance, true)];

function fakeSound(): Sound & { played: SoundName[] } {
  return { enabled: true, played: [], toggle() { this.enabled = !this.enabled; return this.enabled; }, play(n) { this.played.push(n); } };
}

let root: HTMLElement;
const click = (selector: string) => root.querySelector<HTMLElement>(selector)!.click();
const disabled = (selector: string) => (root.querySelector<HTMLButtonElement>(selector) as HTMLButtonElement).disabled;
const human = (g: Game) => g.seats.find((s) => s.isHuman)!;

function setup(game: Game, sound: Sound = fakeSound()) {
  renderTable(root, game);
  bindControls(root, game, sound);
  return sound;
}

beforeEach(() => {
  localStorage.clear();
  root = document.createElement("div");
  document.body.replaceChildren(root);
});

describe("apostas", () => {
  it("clicar numa ficha aposta; apostar distribui; aposta anterior e próxima rodada seguem o fluxo", () => {
    const game = new Game({ source: queue("10", "9", "9", "8"), seats: solo() });
    setup(game);
    expect(disabled('[data-action="apostar"]')).toBe(true);
    click('[data-chip="25"]');
    expect(human(game).bet).toBe(25);
    expect(disabled('[data-action="apostar"]')).toBe(false);
    click('[data-action="apostar"]');
    expect(game.phase).toBe("jogadas");
    click('[data-action="manter"]');
    expect(game.phase).toBe("fim");
    expect(disabled('[data-action="proxima-rodada"]')).toBe(false);
    click('[data-action="proxima-rodada"]');
    expect(game.phase).toBe("apostas");
    click('[data-action="aposta-anterior"]');
    expect(human(game).bet).toBe(25);
  });

  it("fichas acima do saldo ficam desabilitadas, e aposta anterior só existe depois de uma rodada", () => {
    setup(new Game({ source: queue(), seats: solo(30) }));
    expect(disabled('[data-chip="25"]')).toBe(false);
    expect(disabled('[data-chip="100"]')).toBe(true);
    expect(disabled('[data-action="aposta-anterior"]')).toBe(true);
  });
});

describe("jogadas", () => {
  it("só habilita as jogadas permitidas e desabilita as fichas durante a rodada", () => {
    const game = new Game({ source: queue("8", "6", "3", "10"), seats: solo() });
    setup(game);
    expect(disabled('[data-action="pedir"]')).toBe(true);
    click('[data-chip="25"]');
    click('[data-action="apostar"]');
    for (const a of ["pedir", "dobrar", "manter", "correr"]) expect(disabled(`[data-action="${a}"]`)).toBe(false);
    expect(disabled('[data-action="dividir"]')).toBe(true);
    expect(disabled('[data-chip="1"]')).toBe(true);
    click('[data-action="pedir"]');
    expect(disabled('[data-action="correr"]')).toBe(true);
  });

  it("seguro: botões aceitam ou recusam", () => {
    const game = new Game({ source: queue("9", "A", "8", "5"), seats: solo() });
    setup(game);
    click('[data-chip="25"]');
    click('[data-action="apostar"]');
    click('[data-action="seguro-sim"]');
    expect(human(game).insurance).toBe(12);
    expect(game.phase).toBe("jogadas");
  });

  it("sem fichas, reiniciar devolve o saldo inicial", () => {
    const game = new Game({ source: queue(), seats: solo(0) });
    setup(game);
    click('[data-action="reiniciar"]');
    expect(human(game).balance).toBe(1015);
  });
});

describe("som, informações e fechar", () => {
  it("toca sons de ficha, carta e resultado", () => {
    const sound = fakeSound();
    const game = new Game({ source: queue("10", "6", "9", "10", "K"), seats: solo() });
    setup(game, sound);
    click('[data-chip="25"]');
    click('[data-action="apostar"]');
    click('[data-action="pedir"]');
    expect(sound.played[0]).toBe("chip");
    expect(sound.played).toContain("card");
    expect(sound.played).toContain("lose");
  });

  it("o ícone de som liga e desliga, refletido em aria-pressed", () => {
    const sound = setup(new Game({ source: queue(), seats: solo() }));
    click('[data-action="som"]');
    expect(sound.enabled).toBe(false);
    expect(root.querySelector('[data-action="som"]')?.getAttribute("aria-pressed")).toBe("false");
  });

  it("informações abre e fecha o modal, inclusive com Escape", () => {
    setup(new Game({ source: queue(), seats: solo() }));
    const modal = root.querySelector<HTMLElement>("[data-modal]")!;
    expect(modal.hidden).toBe(true);
    click('[data-action="info"]');
    expect(modal.hidden).toBe(false);
    expect(modal.textContent).toContain("blackjack paga 3 para 2");
    root.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(modal.hidden).toBe(true);
    click('[data-action="info"]');
    click('[data-action="fechar-info"]');
    expect(modal.hidden).toBe(true);
  });

  it("o modal leva o foco para dentro, bloqueia o resto da mesa e devolve o foco ao fechar", () => {
    setup(new Game({ source: queue(), seats: solo() }));
    const infoButton = root.querySelector<HTMLElement>('[data-action="info"]')!;
    const modal = root.querySelector<HTMLElement>("[data-modal]")!;
    infoButton.focus();
    infoButton.click();
    expect(document.activeElement).toBe(root.querySelector('[data-action="fechar-info"]'));
    expect(root.querySelector(".felt")?.hasAttribute("inert")).toBe(true);
    expect(modal.hasAttribute("inert")).toBe(false);
    modal.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    expect(modal.hidden).toBe(true);
    expect(root.querySelector(".felt")?.hasAttribute("inert")).toBe(false);
    expect(document.activeElement).toBe(infoButton);
  });

  it("clicar no fundo escuro fecha o modal", () => {
    setup(new Game({ source: queue(), seats: solo() }));
    click('[data-action="info"]');
    root.querySelector<HTMLElement>("[data-modal]")!.click();
    expect(root.querySelector<HTMLElement>("[data-modal]")!.hidden).toBe(true);
  });

  it("ligar os controles duas vezes não duplica o modal nem as ações", () => {
    const game = new Game({ source: queue(), seats: solo() });
    renderTable(root, game);
    bindControls(root, game, fakeSound());
    bindControls(root, game, fakeSound());
    expect(root.querySelectorAll("[data-modal]")).toHaveLength(1);
    click('[data-chip="5"]');
    expect(human(game).bet).toBe(5);
  });

  it("fechar pede confirmação antes de reiniciar o jogo", () => {
    const game = new Game({ source: queue(), seats: solo(200) });
    setup(game);
    const confirm = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    click('[data-action="fechar"]');
    expect(human(game).balance).toBe(200);
    click('[data-action="fechar"]');
    expect(human(game).balance).toBe(1015);
    expect(confirm).toHaveBeenCalledTimes(2);
  });
});

describe("animações por diferença", () => {
  it("só as cartas novas recebem a classe de animação", () => {
    const game = new Game({ source: queue("5", "6", "3", "10", "2"), seats: solo() });
    setup(game);
    click('[data-chip="25"]');
    click('[data-action="apostar"]');
    expect(root.querySelectorAll('[data-hands="juca"] .deal-in')).toHaveLength(2);
    click('[data-action="pedir"]');
    expect(root.querySelectorAll('[data-hands="juca"] .card')).toHaveLength(3);
    expect(root.querySelectorAll('[data-hands="juca"] .deal-in')).toHaveLength(1);
  });

  it("a carta virada do crupiê ganha animação de virar ao abrir", () => {
    const game = new Game({ source: queue("10", "6", "9", "10", "K"), seats: solo() });
    setup(game);
    click('[data-chip="25"]');
    click('[data-action="apostar"]');
    expect(root.querySelectorAll("[data-dealer] .flip-in")).toHaveLength(0);
    click('[data-action="manter"]');
    expect(root.querySelectorAll("[data-dealer] .flip-in")).toHaveLength(1);
  });
});

describe("retrato do Juca", () => {
  it("se a imagem não carrega, mostra a silhueta e nenhuma imagem quebrada", () => {
    setup(new Game({ source: queue(), seats: solo() }));
    const img = root.querySelector<HTMLImageElement>(".portrait img")!;
    expect(img).not.toBeNull();
    img.dispatchEvent(new Event("error"));
    expect(root.querySelector(".portrait img")).toBeNull();
    expect(root.querySelector(".portrait svg")).not.toBeNull();
  });
});

describe("createSound", () => {
  it("retoma o contexto de áudio suspenso antes de tocar", () => {
    const resume = vi.fn();
    const node = { connect: (n: unknown) => n, frequency: {}, gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, start: vi.fn(), stop: vi.fn() };
    class FakeContext {
      state = "suspended";
      currentTime = 0;
      destination = {};
      resume = resume;
      createOscillator = () => node;
      createGain = () => node;
    }
    vi.stubGlobal("AudioContext", FakeContext);
    createSound().play("chip");
    vi.unstubAllGlobals();
    expect(resume).toHaveBeenCalled();
  });

  it("funciona sem AudioContext (ambiente sem áudio) e respeita o liga/desliga", () => {
    const sound = createSound();
    expect(() => sound.play("chip")).not.toThrow();
    expect(sound.toggle()).toBe(false);
    expect(() => sound.play("win")).not.toThrow();
  });
});
