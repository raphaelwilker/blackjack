import { INITIAL_BALANCE } from "./constants";

const BALANCE_KEY = "blackjack.juca.saldo";

/** Lê o saldo salvo; qualquer valor ausente ou inválido volta ao saldo inicial. */
export function loadBalance(): number {
  if (typeof localStorage === "undefined") return INITIAL_BALANCE;
  const balance = Number(localStorage.getItem(BALANCE_KEY));
  return Number.isInteger(balance) && balance > 0 ? balance : INITIAL_BALANCE;
}

export function saveBalance(balance: number): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(BALANCE_KEY, String(balance));
  } catch {
    // Armazenamento indisponível (modo privado, cota): o jogo segue sem persistir.
  }
}
