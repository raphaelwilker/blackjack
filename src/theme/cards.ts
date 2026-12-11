import type { Card, Suit } from "../core/cards";

const SUIT_GLYPH: Record<Suit, string> = { paus: "♣", copas: "♥", espadas: "♠", ouros: "♦" };
const RED_SUITS: readonly Suit[] = ["copas", "ouros"];
const RANK_FONT = 17;
const RANK_FONT_TEN = 15;

export interface SvgAttrs {
  /** Classe extra (ex.: de animação). */
  className?: string;
  /** Posição na fila de animação, usada para escalonar o atraso. */
  delay?: number;
}

/** Atributos `class` e `style` do SVG: classe base, classe extra e atraso de animação. */
function classAndStyle(base: string, { className, delay }: SvgAttrs): string {
  const classes = className ? `${base} ${className}` : base;
  const style = delay === undefined ? "" : ` style="--d:${delay}"`;
  return `class="${classes}"${style}`;
}

/** Carta em SVG; `null` desenha o verso azul. */
export function cardSvg(card: Card | null, attrs: SvgAttrs = {}): string {
  if (card === null) {
    return `<svg ${classAndStyle("card back", attrs)} viewBox="0 0 60 84" role="img" aria-label="carta virada">
  <rect x="1" y="1" width="58" height="82" rx="6" fill="#fff" stroke="#9aa" />
  <rect x="5" y="5" width="50" height="74" rx="4" fill="#1f4f9c"/>
  <path d="M5 5 L55 79 M55 5 L5 79" stroke="#6f9be0" stroke-width="1.5" opacity=".7"/>
  <circle cx="30" cy="42" r="12" fill="none" stroke="#9cc0f5" stroke-width="2"/>
</svg>`;
  }
  const glyph = SUIT_GLYPH[card.suit];
  const color = RED_SUITS.includes(card.suit) ? "#c62828" : "#1b1b1b";
  const size = card.rank === "10" ? RANK_FONT_TEN : RANK_FONT;
  return `<svg ${classAndStyle("card face", attrs)} viewBox="0 0 60 84" role="img" aria-label="${card.rank} de ${card.suit}">
  <rect x="1" y="1" width="58" height="82" rx="6" fill="#fff" stroke="#9aa"/>
  <text x="7" y="20" font-size="${size}" font-weight="700" font-family="system-ui,sans-serif" fill="${color}">${card.rank}</text>
  <text x="7" y="34" font-size="14" fill="${color}">${glyph}</text>
  <text x="30" y="60" text-anchor="middle" font-size="30" fill="${color}">${glyph}</text>
</svg>`;
}
