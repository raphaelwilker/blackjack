import type { Rng } from "./core/cards";

/** Gerador pseudoaleatório determinístico (LCG), para testes repetíveis. */
export function seeded(seed: number): Rng {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}
