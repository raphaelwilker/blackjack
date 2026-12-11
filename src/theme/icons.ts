/** Ícones simples em SVG usados pela interface. */
export const botAvatarSvg = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <rect x="9" y="19" width="19" height="26" rx="9" fill="none" stroke="#f2b705" stroke-width="7"/>
  <rect x="36" y="19" width="19" height="26" rx="9" fill="none" stroke="#f2b705" stroke-width="7"/>
</svg>`;

export const silhouetteSvg = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <rect width="64" height="64" fill="#3a3f45"/>
  <circle cx="32" cy="24" r="11" fill="#9aa3ab"/>
  <path d="M10 64c2-16 12-22 22-22s20 6 22 22z" fill="#9aa3ab"/>
</svg>`;

export const soundSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/><path d="M16 8c2 2 2 6 0 8M18.5 5.5c3.5 3.5 3.5 9.5 0 13" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
export const infoSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor"/><path d="M12 11v6" stroke="#222" stroke-width="2.4" stroke-linecap="round"/><circle cx="12" cy="7.4" r="1.5" fill="#222"/></svg>`;
export const closeSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#d93025"/><path d="M8 8l8 8M16 8l-8 8" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>`;

const glyph = (body: string) => `<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;

export type ButtonId =
  | "apostar"
  | "aposta-anterior"
  | "proxima-rodada"
  | "pedir"
  | "dobrar"
  | "manter"
  | "correr"
  | "dividir";

/** Ícones dos botões redondos, por botão. */
export const buttonGlyphs: Record<ButtonId, string> = {
  apostar: glyph('<circle cx="20" cy="20" r="11"/><path d="M20 14v12M15 20h10"/>'),
  "aposta-anterior": glyph('<path d="M12 14a11 11 0 1 1-2 9"/><path d="M12 8v6h6"/>'),
  "proxima-rodada": glyph('<path d="M14 10l14 10-14 10z" fill="#fff"/>'),
  pedir: glyph('<rect x="10" y="7" width="20" height="26" rx="3"/><path d="M20 14v12M14 20h12"/>'),
  dobrar: `<svg viewBox="0 0 40 40" aria-hidden="true"><text x="20" y="27" text-anchor="middle" font-size="20" font-weight="800" font-family="system-ui,sans-serif" fill="#fff">2×</text></svg>`,
  manter: glyph('<path d="M14 21V11M19 20V8M24 20V10M29 22V14M14 21c-3-3-5-1-4 2l3 8c1 3 4 4 8 4 5 0 8-3 8-9"/>'),
  correr: glyph('<path d="M13 32V9M13 10h16l-4 6 4 6H13"/>'),
  dividir: glyph('<rect x="6" y="11" width="13" height="18" rx="2"/><rect x="21" y="11" width="13" height="18" rx="2"/>'),
};
