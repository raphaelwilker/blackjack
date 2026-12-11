import { handValue, type Card } from "../core/cards";
import { CHIP_VALUES } from "../core/constants";
import { chipsFor, type Game, type HandState, type Seat } from "../core/game";
import type { Outcome } from "../core/rules";
import { cardSvg } from "../theme/cards";
import { chipLabel, chipSvg } from "../theme/chips";
import { botAvatarSvg, closeSvg, infoSvg, silhouetteSvg, soundSvg } from "../theme/icons";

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
const TABLE_RULES = ["blackjack paga 3 para 2", "seguro paga 2 para 1", "crupiê deverá manter em 17 e pedir em 16"];

const OUTCOME_LABEL: Record<Outcome, string> = {
  blackjack: "Blackjack!",
  win: "Ganhou",
  push: "Empate",
  lose: "Perdeu",
  surrender: "Correu",
};

const bound = new WeakMap<HTMLElement, Game>();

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
  const portrait = seat.isHuman ? `<div class="avatar portrait">${silhouetteSvg}</div>` : `<div class="avatar bot">${botAvatarSvg}</div>`;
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
    `<button class="round-btn" data-action="${action}"><span class="glyph"></span><span class="label">${label}</span></button>`;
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

function handHtml(hand: HandState, active: boolean): string {
  const cards = hand.cards.map((c) => cardSvg(c)).join("");
  const result = resultLabel(hand);
  const outcome = hand.outcome ? ` ${hand.outcome}` : "";
  return `<div class="hand${active ? " active" : ""}${outcome}" data-hand>
    <div class="cards">${cards}</div>
    <div class="total">${totalLabel(hand.cards)}${hand.bet > 0 && hand.fromSplit ? ` · ${hand.bet}` : ""}</div>
    ${result ? `<div class="result">${result}</div>` : ""}
  </div>`;
}

function betHtml(seat: Seat): { chips: string; amount: number } {
  const amount = seat.hands.length > 0 ? seat.hands.reduce((sum, h) => sum + h.bet, 0) : seat.bet;
  const chips = chipsFor(amount)
    .slice(0, MAX_CHIPS_SHOWN)
    .map((value, i) => chipSvg(value).replace('class="chip"', `class="chip" style="--i:${i}"`))
    .join("");
  return { chips, amount };
}

function dealerHtml(game: Game): string {
  const cards = game.dealer.map((card, i) => cardSvg(i === 1 && game.holeHidden ? null : card)).join("");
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

function update(root: HTMLElement, game: Game): void {
  const query = <T extends Element>(selector: string) => root.querySelector<T>(selector);
  const turn = game.humanTurn;
  for (const seat of game.seats) {
    const seatEl = query(`[data-seat="${seat.id}"]`);
    const balanceEl = seatEl?.querySelector(".balance");
    if (balanceEl) {
      balanceEl.textContent = String(seat.balance);
      balanceEl.setAttribute("aria-label", `saldo de ${seat.name}: ${seat.balance} fichas`);
    }
    const { chips, amount } = betHtml(seat);
    const spot = query(`[data-bet="${seat.id}"]`);
    if (spot) {
      spot.querySelector(".stack")!.innerHTML = chips;
      spot.querySelector(".amount")!.textContent = String(amount);
    }
    const hands = query(`[data-hands="${seat.id}"]`);
    if (hands) hands.innerHTML = seat.hands.map((h) => handHtml(h, turn?.hand === h)).join("");
  }
  const dealer = query("[data-dealer]");
  if (dealer) dealer.innerHTML = dealerHtml(game);
  const status = query("[data-status]");
  if (status) status.textContent = statusText(game);
  query<HTMLElement>("[data-insurance]")!.hidden = game.phase !== "seguro";
  query<HTMLElement>("[data-reset]")!.hidden = !game.isBroke;
}

/** Desenha a mesa dentro de `root` e a mantém sincronizada com o estado do jogo. */
export function renderTable(root: HTMLElement, game: Game): void {
  if (bound.get(root) !== game) {
    root.innerHTML = buildHtml(game);
    for (const seat of game.seats) {
      const name = root.querySelector(`[data-seat="${seat.id}"] .name`);
      if (name) name.textContent = seat.name;
    }
    bound.set(root, game);
    game.onChange(() => update(root, game));
  }
  update(root, game);
}
