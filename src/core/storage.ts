import { INITIAL_BALANCE } from "./constants";

const BALANCE_KEY = "blackjack.juca.saldo";

/** Onde o saldo do Juca fica guardado entre visitas. */
export interface BalanceStore {
  load(): number;
  save(balance: number): void;
}

function getStorage(): Storage | null {
  return typeof localStorage === "undefined" ? null : localStorage;
}

/** Lê o saldo salvo; qualquer valor ausente ou inválido volta ao saldo inicial. */
export function loadBalance(): number {
  const storage = getStorage();
  if (!storage) return INITIAL_BALANCE;
  try {
    const balance = Number(storage.getItem(BALANCE_KEY));
    return Number.isInteger(balance) && balance > 0 ? balance : INITIAL_BALANCE;
  } catch {
    return INITIAL_BALANCE; // Armazenamento bloqueado (ex.: cookies desativados).
  }
}

export function saveBalance(balance: number): void {
  try {
    getStorage()?.setItem(BALANCE_KEY, String(balance));
  } catch {
    // Armazenamento indisponível (modo privado, cota): o jogo segue sem persistir.
  }
}

export const localBalanceStore: BalanceStore = { load: loadBalance, save: saveBalance };
