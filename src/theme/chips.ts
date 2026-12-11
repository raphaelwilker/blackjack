const LONG_LABEL_FONT = 13;
const SHORT_LABEL_FONT = 16;

const CHIP_COLORS: Record<number, { fill: string; text: string }> = {
  1: { fill: "#2a6fd6", text: "#fff" },
  5: { fill: "#d63a3a", text: "#fff" },
  25: { fill: "#2fa24a", text: "#fff" },
  100: { fill: "#262626", text: "#fff" },
  500: { fill: "#d64a9a", text: "#fff" },
  1000: { fill: "#e8b923", text: "#3a2b00" },
  5000: { fill: "#28a8b8", text: "#fff" },
};

export function chipLabel(value: number): string {
  return value >= 1000 ? `${value / 1000}k` : String(value);
}

/** Ficha redonda em SVG, com borda tracejada como as fichas de cassino. */
export function chipSvg(value: number, attrs: { className?: string; style?: string } = {}): string {
  const colors = CHIP_COLORS[value];
  if (!colors) throw new Error(`Ficha sem cor definida: ${value}`);
  const { fill, text } = colors;
  const label = chipLabel(value);
  return `<svg class="chip${attrs.className ? ` ${attrs.className}` : ""}"${attrs.style ? ` style="${attrs.style}"` : ""} viewBox="0 0 64 64" aria-hidden="true">
  <circle cx="32" cy="32" r="30" fill="${fill}" stroke="rgba(0,0,0,.35)" stroke-width="2"/>
  <circle cx="32" cy="32" r="25" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="7 6" opacity=".85"/>
  <circle cx="32" cy="32" r="17" fill="${fill}" stroke="rgba(255,255,255,.5)" stroke-width="1.5"/>
  <text x="32" y="37" text-anchor="middle" font-size="${label.length > 2 ? LONG_LABEL_FONT : SHORT_LABEL_FONT}" font-weight="700" font-family="system-ui,sans-serif" fill="${text}">${label}</text>
</svg>`;
}
