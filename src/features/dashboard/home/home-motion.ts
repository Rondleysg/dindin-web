import { type Variants } from 'motion/react';

/** Cada card entra subindo um pouco, um depois do outro (o pai dá o ritmo). */
export const CARD_ENTER: Variants = {
  hidden: { opacity: 0, y: 12 },
  shown: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
};

/** Variação contra outro valor, em %, com sinal. `null` quando não há base. */
export function percentChange(now: number, before: number): number | null {
  if (before <= 0) return null;
  return Math.round(((now - before) / before) * 100);
}
