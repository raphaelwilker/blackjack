import { CHIP_VALUES, TABLE_RULES } from "../core/constants";
import type { Game, Seat } from "../core/game";
import { cardSvg } from "../theme/cards";
import { chipLabel, chipSvg } from "../theme/chips";
import { botAvatarSvg, buttonGlyphs, closeSvg, infoSvg, soundSvg, type ButtonId } from "../theme/icons";
import { BET_BUTTONS, MOVE_BUTTONS, buttonLabel } from "./buttons";

type Point = readonly [x: number, y: number];

interface SeatLayout {
  /** Posição do avatar e do nome (em % do palco). */
  seat: Point;
  /** Posição da marca de aposta e das cartas (em % do palco). */
  spot: Point;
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

/** Um arco por regra de `TABLE_RULES`, na mesma ordem. */
const RULE_ARCS = [
  { path: "M 180 330 Q 500 170 820 330", fontSize: 34 },
  { path: "M 200 385 Q 500 235 800 385", fontSize: 30 },
  { path: "M 120 330 Q 500 40 880 330", fontSize: 28 },
] as const;

function rulesOnFeltSvg(): string {
  const rules = TABLE_RULES.map((rule, i) => ({ rule, arc: RULE_ARCS[i], id: `arc${i}` }));
  const paths = rules.map(({ arc, id }) => `<path id="${id}" d="${arc.path}" fill="none"/>`).join("");
  const texts = rules
    .map(
      ({ rule, arc, id }) =>
        `<text font-size="${arc.fontSize}" class="felt-text"><textPath href="#${id}" startOffset="50%" text-anchor="middle">${rule}</textPath></text>`,
    )
    .join("");
  return `<svg class="felt-rules" viewBox="0 0 1000 520" role="img" aria-label="Regras da mesa: ${TABLE_RULES.join("; ")}"><defs>${paths}</defs>${texts}</svg>`;
}

function seatMarkup(seat: Seat): string {
  const { seat: [seatX, seatY], spot: [spotX, spotY] } = SEAT_LAYOUT[seat.id] ?? DEFAULT_LAYOUT;
  const avatar = seat.isHuman
    ? `<div class="avatar portrait"><img src="juca.png" alt="Juca"></div>`
    : `<div class="avatar bot">${botAvatarSvg}</div>`;
  return `
  <div class="betspot" data-bet="${seat.id}" style="left:${spotX}%;top:${spotY}%"><div class="stack"></div><span class="amount">0</span></div>
  <div class="hands" data-hands="${seat.id}" style="left:${spotX}%;top:${spotY}%"></div>
  <div class="seat${seat.isHuman ? " human" : ""}" data-seat="${seat.id}" style="left:${seatX}%;top:${seatY}%">
    ${avatar}
    <div class="name"></div>
    <div class="balance"></div>
  </div>`;
}

const roundButton = (id: ButtonId) =>
  `<button class="round-btn" data-action="${id}"><span class="glyph">${buttonGlyphs[id]}</span><span class="label">${buttonLabel(id)}</span></button>`;

/** Estrutura fixa da mesa; o que muda a cada jogada é desenhado em `table.ts`. */
export function tableMarkup(game: Game): string {
  const chipButtons = CHIP_VALUES.map(
    (value) => `<button class="chip-btn" data-chip="${value}" aria-label="ficha de ${chipLabel(value)}">${chipSvg(value)}</button>`,
  ).join("");
  const tray = CHIP_VALUES.map((value) => `<div class="slot">${chipSvg(value)}</div>`).join("");
  return `
<div class="stage"><div class="rotate-hint">Gire o aparelho para jogar</div><div class="board">
  <div class="felt"></div>
  ${rulesOnFeltSvg()}
  <div class="logo">BLACKJACK</div>
  <div class="top-icons">
    <button data-action="som" aria-label="som">${soundSvg}</button>
    <button data-action="info" aria-label="informações">${infoSvg}</button>
    <button data-action="fechar" aria-label="fechar">${closeSvg}</button>
  </div>
  <div class="tray" data-tray>${tray}</div>
  <div class="shoe">${cardSvg(null)}</div>
  <div class="dealer-hand" data-dealer></div>
  ${game.seats.map(seatMarkup).join("")}
  <div class="status" data-status role="status" aria-live="polite"></div>
  <div class="insurance" data-insurance hidden>
    <button data-action="seguro-sim">seguro</button><button data-action="seguro-nao">sem seguro</button>
  </div>
  <div class="bar chips-bar">${chipButtons}</div>
  <div class="bar bet-bar">${BET_BUTTONS.map(roundButton).join("")}</div>
  <div class="bar move-bar">${MOVE_BUTTONS.map(roundButton).join("")}</div>
  <div class="reset" data-reset hidden><span>Sem fichas!</span><button data-action="reiniciar">reiniciar</button></div>
</div></div>`;
}
