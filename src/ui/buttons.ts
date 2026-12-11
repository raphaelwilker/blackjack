import type { Action } from "../core/game";
import type { ButtonId } from "../theme/icons";

export const BET_BUTTONS = ["apostar", "aposta-anterior", "proxima-rodada"] as const satisfies readonly ButtonId[];
export const MOVE_BUTTONS = ["pedir", "dobrar", "manter", "correr", "dividir"] as const satisfies readonly (ButtonId & Action)[];

/** As jogadas, na ordem em que aparecem na mesa. */
export const MOVE_ACTIONS: readonly Action[] = MOVE_BUTTONS;

const LABELS_THAT_DIFFER_FROM_ID: Partial<Record<ButtonId, string>> = {
  "aposta-anterior": "aposta anterior",
  "proxima-rodada": "próxima rodada",
};

export const buttonLabel = (id: ButtonId): string => LABELS_THAT_DIFFER_FROM_ID[id] ?? id;
