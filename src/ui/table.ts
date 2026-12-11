import { handValue, type Card } from "../core/cards";
import { CHIP_VALUES } from "../core/constants";
import { chipsFor, type Game, type HandState, type Seat } from "../core/game";
import type { Outcome } from "../core/rules";
import { cardSvg } from "../theme/cards";
import { chipLabel, chipSvg } from "../theme/chips";
import { botAvatarSvg, buttonGlyphs, closeSvg, infoSvg, silhouetteSvg, soundSvg } from "../theme/icons";

interface SeatLayout {
  /** Posição do avatar/nome (em % do palco). */
  seat: [number, number];
  /** Posição da marca de aposta e das cartas (em % do palco). */
  spot: [number, number];
}

/** Disposição medida no print do jogo original (palco 7:5). */
const SEAT_LAYOUT: Record<string, SeatLayout> = {
  bot5: { seat: [7, 59], spot: [15, 40] },
  bot4: { seat: [25, 70], spot: [30, 52] },
  juca: { seat: [44, 79], spot: [50, 59] },
  bot2: { seat: [74, 70], spot: [70, 52] },
  bot1: { seat: [92, 59], spot: [85, 40] },
};

const DEFAULT_LAYOUT: SeatLayout = { seat: [50, 79], spot: [50, 59] };
const MAX_CHIPS_SHOWN = 6;
export const TABLE_RULES = ["blackjack paga 3 para 2", "seguro paga 2 para 1", "crupiê deverá manter em 17 e pedir em 16"];

const OUTCOME_LABEL: Record<Outcome, string> = {
  blackjack: "Blackjack!",
  win: "Ganhou",
  push: "Empate",
  lose: "Perdeu",
  surrender: "Correu",
};

/**
 * Memória do último desenho, para animar só o que é novo: quantos itens cada
 * lista tinha e se a carta virada do crupiê estava escondida.
 */
interface RenderState {
  game: Game;
  counts: Map<string, number>;
  holeHidden: boolean;
}

const bound = new WeakMap<HTMLElement, RenderState>();

/** Entrega, em ordem, o atraso de animação de cada elemento novo do desenho atual. */
class AnimationQueue {
  private next = 0;
  take(): number {
    return this.next++;
  }
}

/** Itens a partir de `previous` são novos: devolve classe e atraso, ou nada para os antigos. */
function freshness(index: number, previous: number, className: string, queue: AnimationQueue) {
  return index >= previous ? { className, delay: queue.take() } : {};
}

const BUTTONS_BETTING = [
  ["apostar", "apostar"],
  ["aposta-anterior", "aposta anterior"],
  ["proxima-rodada", "próxima rodada"],
] as const;
const BUTTONS_MOVES = [
  ["pedir", "pedir"],
  ["dobrar", "dobrar"],
  ["manter", "manter"],
  ["correr", "correr"],
  ["dividir", "dividir"],
] as const;

function tableTextSvg(): string {
  const arcs = [
    { d: "M 180 330 Q 500 170 820 330", size: 34, dy: 0 },
    { d: "M 200 385 Q 500 235 800 385", size: 30, dy: 0 },
    { d: "M 120 330 Q 500 40 880 330", size: 28, dy: 0 },
  ];
  const paths = arcs.map((a, i) => `<path id="arc${i}" d="${a.d}" fill="none"/>`).join("");
  const texts = arcs
    .map(
      (a, i) =>
        `<text font-size="${a.size}" class="felt-text"><textPath href="#arc${i}" startOffset="50%" text-anchor="middle">${TABLE_RULES[i]}</textPath></text>`,
    )
    .join("");
  return `<svg class="felt-rules" viewBox="0 0 1000 520" role="img" aria-label="Regras da mesa: ${TABLE_RULES.join("; ")}"><defs>${paths}</defs>${texts}</svg>`;
}

function seatHtml(seat: Seat): string {
  const { seat: [sx, sy], spot: [bx, by] } = SEAT_LAYOUT[seat.id] ?? DEFAULT_LAYOUT;
  const portrait = seat.isHuman ? `<div class="avatar portrait"><img src="juca.png" alt="Juca"></div>` : `<div class="avatar bot">${botAvatarSvg}</div>`;
  return `
  <div class="betspot" data-bet="${seat.id}" style="left:${bx}%;top:${by}%"><div class="stack"></div><span class="amount">0</span></div>
  <div class="hands" data-hands="${seat.id}" style="left:${bx}%;top:${by}%"></div>
  <div class="seat${seat.isHuman ? " human" : ""}" data-seat="${seat.id}" style="left:${sx}%;top:${sy}%">
    ${portrait}
    <div class="name"></div>
    <div class="balance" aria-label="saldo de ${"${seat.isHuman ? 'Juca' : 'bot'}"}"></div>
  </div>`;
}

function buildHtml(game: Game): string {
  const chips = CHIP_VALUES.map(
    (v) => `<button class="chip-btn" data-chip="${v}" aria-label="ficha de ${chipLabel(v)}">${chipSvg(v)}</button>`,
  ).join("");
  const tray = CHIP_VALUES.map((v) => `<div class="slot">${chipSvg(v)}</div>`).join("");
  const button = ([action, label]: readonly [string, string]) =>
    `<button class="round-btn" data-action="${action}"><span class="glyph">${buttonGlyphs[action]}</span><span class="label">${label}</span></button>`;
  return `
<div class="stage"><div class="rotate-hint">Gire o aparelho para jogar</div><div class="board">
  <div class="felt"></div>
  ${tableTextSvg()}
  <div class="logo">BLACKJACK</div>
  <div class="top-icons">
    <button data-action="som" aria-label="som">${soundSvg}</button>
    <button data-action="info" aria-label="informações">${infoSvg}</button>
    <button data-action="fechar" aria-label="fechar">${closeSvg}</button>
  </div>
  <div class="tray" data-tray>${tray}</div>
  <div class="shoe">${cardSvg(null)}</div>
  <div class="dealer-hand" data-dealer></div>
  ${game.seats.map(seatHtml).join("")}
  <div class="status" data-status role="status" aria-live="polite"></div>
  <div class="insurance" data-insurance hidden>
    <button data-action="seguro-sim">seguro</button><button data-action="seguro-nao">sem seguro</button>
  </div>
  <div class="bar chips-bar">${chips}</div>
  <div class="bar bet-bar">${BUTTONS_BETTING.map(button).join("")}</div>
  <div class="bar move-bar">${BUTTONS_MOVES.map(button).join("")}</div>
  <div class="reset" data-reset hidden><span>Sem fichas!</span><button data-action="reiniciar">reiniciar</button></div>
</div></div>`;
}

function totalLabel(cards: readonly Card[]): string {
  const { total, soft } = handValue(cards);
  return soft && total < 21 ? `${total - 10}/${total}` : String(total);
}

function resultLabel(hand: HandState): string {
  if (!hand.outcome) return "";
  if (hand.outcome === "lose" && handValue(hand.cards).total > 21) return "Estourou";
  return OUTCOME_LABEL[hand.outcome];
}

function handHtml(hand: HandState, active: boolean, previous: number, queue: AnimationQueue): string {
  const cards = hand.cards.map((c, i) => cardSvg(c, freshness(i, previous, "deal-in", queue))).join("");
  const result = resultLabel(hand);
  const outcome = hand.outcome ? ` ${hand.outcome}` : "";
  return `<div class="hand${active ? " active" : ""}${outcome}" data-hand>
    <div class="cards">${cards}</div>
    <div class="total">${totalLabel(hand.cards)}${hand.bet > 0 && hand.fromSplit ? ` · ${hand.bet}` : ""}</div>
    ${result ? `<div class="result">${result}</div>` : ""}
  </div>`;
}

function betHtml(seat: Seat, previous: number): { chips: string; shown: number; amount: number } {
  const amount = seat.hands.length > 0 ? seat.hands.reduce((sum, h) => sum + h.bet, 0) : seat.bet;
  const values = chipsFor(amount).slice(0, MAX_CHIPS_SHOWN);
  const chips = values
    .map((value, i) => chipSvg(value, { className: i >= previous ? "drop-in" : undefined, style: `--i:${i}` }))
    .join("");
  return { chips, shown: values.length, amount };
}

function dealerHtml(game: Game, previous: number, wasHidden: boolean, queue: AnimationQueue): string {
  const flipped = wasHidden && !game.holeHidden;
  const cards = game.dealer
    .map((card, i) => {
      if (i === 1 && game.holeHidden) return cardSvg(null, freshness(i, previous, "deal-in", queue));
      const attrs = i === 1 && flipped ? { className: "flip-in", delay: queue.take() } : freshness(i, previous, "deal-in", queue);
      return cardSvg(card, attrs);
    })
    .join("");
  const total = game.dealer.length > 0 && !game.holeHidden ? `<div class="total">${totalLabel(game.dealer)}</div>` : "";
  return `<div class="cards">${cards}</div>${total}`;
}

function statusText(game: Game): string {
  switch (game.phase) {
    case "apostas":
      return game.isBroke ? "Você ficou sem fichas" : "Faça sua aposta";
    case "seguro":
      return "Seguro? Paga 2 para 1";
    case "jogadas":
      return game.humanTurn ? "Sua vez, Juca" : "Aguarde...";
    case "crupie":
      return "Vez do crupiê";
    case "fim":
      return "Fim da rodada";
  }
}

function update(root: HTMLElement, state: RenderState): void {
  const { game } = state;
  const query = <T extends Element>(selector: string) => root.querySelector<T>(selector);
  const turn = game.humanTurn;
  const queue = new AnimationQueue();
  const counts = new Map<string, number>();
  const dealer = query("[data-dealer]");
  if (dealer) {
    dealer.innerHTML = dealerHtml(game, state.counts.get("dealer") ?? 0, state.holeHidden, queue);
    counts.set("dealer", game.dealer.length);
  }
  for (const seat of game.seats) {
    const balanceEl = query(`[data-seat="${seat.id}"] .balance`);
    if (balanceEl) {
      balanceEl.textContent = String(seat.balance);
      balanceEl.setAttribute("aria-label", `saldo de ${seat.name}: ${seat.balance} fichas`);
    }
    const betKey = `bet:${seat.id}`;
    const { chips, shown, amount } = betHtml(seat, state.counts.get(betKey) ?? 0);
    counts.set(betKey, shown);
    const spot = query(`[data-bet="${seat.id}"]`);
    if (spot) {
      spot.querySelector(".stack")!.innerHTML = chips;
      spot.querySelector(".amount")!.textContent = String(amount);
    }
    const hands = query(`[data-hands="${seat.id}"]`);
    if (hands) {
      hands.innerHTML = seat.hands
        .map((hand, i) => {
          const key = `hand:${seat.id}:${i}`;
          counts.set(key, hand.cards.length);
          return handHtml(hand, turn?.hand === hand, state.counts.get(key) ?? 0, queue);
        })
        .join("");
    }
  }
  state.counts = counts;
  state.holeHidden = game.holeHidden;
  const status = query("[data-status]");
  if (status) status.textContent = statusText(game);
  query<HTMLElement>("[data-insurance]")!.hidden = game.phase !== "seguro";
  query<HTMLElement>("[data-reset]")!.hidden = !game.isBroke;
}

/** Sem imagem do Juca (public/juca.png), mostra a silhueta em vez de uma imagem quebrada. */
function useSilhouetteWhenPortraitMissing(root: HTMLElement): void {
  root.querySelector(".portrait img")?.addEventListener("error", (event) => {
    (event.target as HTMLElement).parentElement!.innerHTML = silhouetteSvg;
  });
}

/** Desenha a mesa dentro de `root` e a mantém sincronizada com o estado do jogo. */
export function renderTable(root: HTMLElement, game: Game): void {
  let state = bound.get(root);
  if (state?.game !== game) {
    root.innerHTML = buildHtml(game);
    for (const seat of game.seats) {
      const name = root.querySelector(`[data-seat="${seat.id}"] .name`);
      if (name) name.textContent = seat.name;
    }
    useSilhouetteWhenPortraitMissing(root);
    const fresh: RenderState = { game, counts: new Map(), holeHidden: true };
    bound.set(root, fresh);
    state = fresh;
    game.onChange(() => update(root, fresh));
  }
  update(root, state);
}
