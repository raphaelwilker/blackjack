import type { Action, Game } from "../core/game";
import { createSound, type Sound } from "./sound";
import { TABLE_RULES } from "./table";

const MOVE_ACTIONS: readonly Action[] = ["pedir", "dobrar", "manter", "correr", "dividir"];
const RESTART_CONFIRMATION = "Reiniciar o jogo? Todos os saldos voltam ao início.";

const MODAL_HTML = `
<div class="modal" data-modal role="dialog" aria-modal="true" aria-label="Como jogar" hidden>
  <div class="modal-card">
    <h2>Como jogar</h2>
    <ul>
      ${TABLE_RULES.map((rule) => `<li>${rule}</li>`).join("")}
      <li>dobrar: dobra a aposta e recebe uma única carta</li>
      <li>dividir: separa um par em duas mãos (até 4)</li>
      <li>correr: desiste e recupera metade da aposta, só na primeira jogada</li>
    </ul>
    <p>Recriação independente de um jogo de blackjack em Flash, feita a partir de vídeos do jogo original.
       Arte, código e sons são novos.</p>
    <button data-action="fechar-info">fechar</button>
  </div>
</div>`;

function cardsOnTable(game: Game): number {
  return game.dealer.length + game.seats.reduce((n, s) => n + s.hands.reduce((m, h) => m + h.cards.length, 0), 0);
}

/** Som do resultado da rodada do Juca, ou nada em caso de empate. */
function resultSound(game: Game): "win" | "lose" | null {
  const outcomes = game.human.hands.map((h) => h.outcome);
  if (outcomes.some((o) => o === "win" || o === "blackjack")) return "win";
  return outcomes.some((o) => o === "lose") ? "lose" : null;
}

function syncButtons(root: HTMLElement, game: Game): void {
  const betting = game.phase === "apostas";
  const available = game.availableActions();
  const set = (selector: string, enabled: boolean) => {
    const el = root.querySelector<HTMLButtonElement>(selector);
    if (el) el.disabled = !enabled;
  };
  for (const chip of root.querySelectorAll<HTMLButtonElement>("[data-chip]")) {
    chip.disabled = !(betting && Number(chip.dataset.chip) <= game.human.balance);
  }
  set('[data-action="apostar"]', betting && game.human.bet > 0);
  set('[data-action="aposta-anterior"]', betting && game.hasPreviousBet);
  set('[data-action="proxima-rodada"]', game.phase === "fim");
  for (const action of MOVE_ACTIONS) set(`[data-action="${action}"]`, available.includes(action));
}

/** Liga cliques, teclado, sons e estado dos botões ao jogo. */
export function bindControls(root: HTMLElement, game: Game, sound: Sound = createSound()): void {
  root.querySelector(".board")?.insertAdjacentHTML("beforeend", MODAL_HTML);
  const modal = root.querySelector<HTMLElement>("[data-modal]")!;
  const soundButton = root.querySelector<HTMLElement>('[data-action="som"]');

  const placeChip = (value: number) => {
    const before = game.human.bet;
    game.placeBet(value);
    if (game.human.bet !== before) sound.play("chip");
  };

  const actions: Record<string, () => void> = {
    apostar: () => game.deal(),
    "aposta-anterior": () => game.repeatBet(),
    "proxima-rodada": () => game.nextRound(),
    "seguro-sim": () => game.takeInsurance(true),
    "seguro-nao": () => game.takeInsurance(false),
    reiniciar: () => game.reset(),
    fechar: () => window.confirm(RESTART_CONFIRMATION) && game.reset(),
    info: () => void (modal.hidden = false),
    "fechar-info": () => void (modal.hidden = true),
    som: () => soundButton?.setAttribute("aria-pressed", String(sound.toggle())),
  };
  for (const move of MOVE_ACTIONS) actions[move] = () => game.act(move);

  root.addEventListener("click", (event) => {
    const target = (event.target as Element).closest<HTMLElement>("[data-chip], [data-action]");
    if (!target) return;
    if (target.dataset.chip) placeChip(Number(target.dataset.chip));
    else actions[target.dataset.action as string]?.();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") modal.hidden = true;
  });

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
    syncButtons(root, game);
  });

  soundButton?.setAttribute("aria-pressed", String(sound.enabled));
  syncButtons(root, game);
}
