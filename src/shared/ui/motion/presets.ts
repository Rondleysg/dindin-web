import { type Variants } from 'motion/react';

/**
 * A linguagem de movimento do Dindin num lugar só. Tudo desacelera no fim
 * (out-expo): o elemento chega rápido e assenta.
 */
export const EASE_OUT = [0.16, 1, 0.3, 1] as const;

/** Durações, em segundos. */
export const DURATION = {
  /** Card entrando na primeira carga. */
  enter: 0.45,
  /** Número herói contando. */
  count: 0.9,
  /** Número de KPI contando. */
  countSmall: 0.6,
  /** Linha ou anel se desenhando. */
  draw: 1,
  /** Barras crescendo da base. */
  bars: 0.6,
  /** Troca de mês ou de filtro deslizando. */
  slide: 0.25,
  /** Hover e pressão. */
  hover: 0.15,
  /** Tooltip aparecendo. */
  tooltip: 0.12,
} as const;

/** Intervalo entre itens que entram em sequência. */
export const STAGGER = { cards: 0.06, bars: 0.04 } as const;

/** Cada card entra subindo um pouco, um depois do outro (o pai dá o ritmo com `FIRST_LOAD`). */
export const ENTER: Variants = {
  hidden: { opacity: 0, y: 12 },
  shown: { opacity: 1, y: 0, transition: { duration: DURATION.enter, ease: EASE_OUT } },
};

/** O pai de uma lista de `ENTER`: os filhos entram um depois do outro. */
export const FIRST_LOAD: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: STAGGER.cards } },
};

/** Props de `whileInView` para o que fica abaixo da dobra: aparece uma vez só, um pouco antes de chegar. */
export const REVEAL = {
  initial: 'hidden',
  whileInView: 'shown',
  viewport: { once: true, margin: '-10%' },
} as const;
