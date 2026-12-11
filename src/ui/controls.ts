import { MAX_HANDS_PER_SEAT, TABLE_RULES } from "../core/constants";
import type { Game } from "../core/game";
import { MOVE_ACTIONS } from "./buttons";
import { createSound, type Sound } from "./sound";

const boundRoots = new WeakSet<HTMLElement>();
const RESTART_CONFIRMATION = "Reiniciar o jogo? Todos os saldos voltam ao início.";

const MODAL_HTML = `
<div class="modal" data-modal role="dialog" aria-modal="true" aria-label="Como jogar" hidden>
  <div class="modal-card">
    <h2>Como jogar</h2>
    <ul>
      ${TABLE_RULES.map((rule) => `<li>${rule}</li>`).join("")}
      <li>dobrar: dobra a aposta e recebe uma única carta</li>
      <li>dividir: separa um par em duas mãos (até ${MAX_HANDS_PER_SEAT})</li>
      <li>correr: desiste e recupera metade da aposta, só na primeira jogada</li>
    </ul>
    <p>Recriação independente de um jogo de blackjack em Flash, feita a partir de vídeos do jogo original.
       Arte, código e sons são novos.</p>
    <button data-action="fechar-info">fechar</button>
  </div>
</div>`;

interface Modal {
  open(): void;
  close(): void;
}

/** Cria o modal de ajuda: leva o foco para dentro, bloqueia o resto da mesa e devolve o foco ao fechar. */
function createModal(root: HTMLElement): Modal {
  const board = root.querySelector<HTMLElement>(".board")!;
  board.insertAdjacentHTML("beforeend", MODAL_HTML);
  const modal = board.querySelector<HTMLElement>("[data-modal]")!;
  let returnFocusTo: HTMLElement | null = null;

  const setBackgroundInert = (inert: boolean) => {
    for (const child of board.children) if (child !== modal) child.toggleAttribute("inert", inert);
  };
  modal.addEventListener("click", (event) => {
    if (event.target === modal) close();
  });
  root.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !modal.hidden) close();
  });

  function open() {
    returnFocusTo = document.activeElement as HTMLElement | null;
    setBackgroundInert(true);
    modal.hidden = false;
    modal.querySelector<HTMLElement>('[data-action="fechar-info"]')?.focus();
  }
  function close() {
    modal.hidden = true;
    setBackgroundInert(false);
    returnFocusTo?.focus();
  }
  return { open, close };
}

function cardsOnTable(game: Game): number {
  return game.dealer.length + game.seats.reduce((n, seat) => n + seat.hands.reduce((m, hand) => m + hand.cards.length, 0), 0);
}

/** Som do resultado da rodada do Juca, ou nada em caso de empate. */
function resultSound(game: Game): "win" | "lose" | null {
  const outcomes = game.human.hands.map((hand) => hand.outcome);
  if (outcomes.some((outcome) => outcome === "win" || outcome === "blackjack")) return "win";
  return outcomes.some((outcome) => outcome === "lose") ? "lose" : null;
}

/** Toca o som de carta quando entram cartas na mesa e o de resultado quando a rodada termina. */
function attachSoundEffects(game: Game, sound: Sound): void {
  let previousCards = cardsOnTable(game);
  let previousPhase = game.phase;
  game.onChange(() => {
    const cards = cardsOnTable(game);
    if (cards > previousCards) sound.play("card");
    previousCards = cards;
    if (game.phase === "fim" && previousPhase !== "fim") {
      const result = resultSound(game);
      if (result) sound.play(result);
    }
    previousPhase = game.phase;
  });
}

function syncButtons(root: HTMLElement, game: Game): void {
  const betting = game.phase === "apostas";
  const available = game.availableActions();
  const setEnabled = (selector: string, enabled: boolean) => {
    const button = root.querySelector<HTMLButtonElement>(selector);
    if (button) button.disabled = !enabled;
  };
  for (const chip of root.querySelectorAll<HTMLButtonElement>("[data-chip]")) {
    chip.disabled = !(betting && Number(chip.dataset.chip) <= game.human.balance);
  }
  setEnabled('[data-action="apostar"]', betting && game.human.bet > 0);
  setEnabled('[data-action="aposta-anterior"]', betting && game.hasPreviousBet);
  setEnabled('[data-action="proxima-rodada"]', game.phase === "fim");
  for (const action of MOVE_ACTIONS) setEnabled(`[data-action="${action}"]`, available.includes(action));
}

function buildActions(game: Game, modal: Modal, sound: Sound, soundButton: Element | null): Record<string, () => void> {
  const actions: Record<string, () => void> = {
    apostar: () => game.deal(),
    "aposta-anterior": () => game.repeatBet(),
    "proxima-rodada": () => game.nextRound(),
    "seguro-sim": () => game.acceptInsurance(),
    "seguro-nao": () => game.declineInsurance(),
    reiniciar: () => game.reset(),
    fechar: () => {
      if (window.confirm(RESTART_CONFIRMATION)) game.reset();
    },
    info: () => modal.open(),
    "fechar-info": () => modal.close(),
    som: () => soundButton?.setAttribute("aria-pressed", String(sound.toggle())),
  };
  for (const move of MOVE_ACTIONS) actions[move] = () => game.act(move);
  return actions;
}

function wireClicks(root: HTMLElement, game: Game, sound: Sound, actions: Record<string, () => void>): void {
  root.addEventListener("click", (event) => {
    const target = (event.target as Element).closest<HTMLElement>("[data-chip], [data-action]");
    if (!target) return;
    if (target.dataset.chip) {
      const before = game.human.bet;
      game.placeBet(Number(target.dataset.chip));
      if (game.human.bet !== before) sound.play("chip");
    } else {
      actions[target.dataset.action as string]?.();
    }
  });
}

/** Liga cliques, teclado, sons e estado dos botões ao jogo. */
export function bindControls(root: HTMLElement, game: Game, sound: Sound = createSound()): void {
  if (boundRoots.has(root)) return;
  boundRoots.add(root);
  const modal = createModal(root);
  const soundButton = root.querySelector('[data-action="som"]');

  attachSoundEffects(game, sound);
  wireClicks(root, game, sound, buildActions(game, modal, sound, soundButton));
  game.onChange(() => syncButtons(root, game));

  soundButton?.setAttribute("aria-pressed", String(sound.enabled));
  syncButtons(root, game);
}
