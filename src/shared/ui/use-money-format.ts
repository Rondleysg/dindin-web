import { useMemo } from 'react';
import {
  formatCents as formatCentsRaw,
  formatCompactCents as formatCompactCentsRaw,
  formatSignedCents as formatSignedCentsRaw,
  HIDDEN_MONEY,
  maskMoneyText,
} from '@shared/lib/format';
import { useHideValues } from './hide-values';

export interface IMoneyFormat {
  readonly hidden: boolean;
  readonly formatCents: (cents: number, currency?: string) => string;
  readonly formatSignedCents: (cents: number, currency?: string) => string;
  readonly formatCompactCents: (cents: number, currency?: string) => string;
  /** Mascara os valores de um texto pronto (frases da API, rótulos montados). */
  readonly maskMoney: (text: string) => string;
}

/**
 * Os formatadores de dinheiro que respeitam o modo "ocultar valores". Para
 * onde o valor vira texto e não dá para usar `<Money>`: gráficos, `title`,
 * rótulos e frases.
 */
export function useMoneyFormat(): IMoneyFormat {
  const { hidden } = useHideValues();
  return useMemo(
    () => ({
      hidden,
      formatCents: (cents, currency) => (hidden ? HIDDEN_MONEY : formatCentsRaw(cents, currency)),
      formatSignedCents: (cents, currency) =>
        hidden ? HIDDEN_MONEY : formatSignedCentsRaw(cents, currency),
      formatCompactCents: (cents, currency) =>
        hidden ? HIDDEN_MONEY : formatCompactCentsRaw(cents, currency),
      maskMoney: (text) => maskMoneyText(text, hidden),
    }),
    [hidden],
  );
}
