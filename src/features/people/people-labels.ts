import { type IAnnotation } from '@features/classification/classification-api';
import { formatCents, parseCents } from '@shared/lib/format';

/** O saldo inicial com o sinal da API: positivo = a pessoa me deve. */
export function openingCentsOf(opening: string, direction: 'THEY_OWE' | 'I_OWE'): number {
  const cents = opening.trim() === '' ? 0 : (parseCents(opening) ?? 0);
  return direction === 'I_OWE' ? -cents : cents;
}

/** "falta R$ 90,00", "crédito de R$ 10,00" ou "em dia". */
export function outstandingLabel(cents: number): string {
  if (cents > 0) return `falta ${formatCents(cents)}`;
  if (cents < 0) return `crédito de ${formatCents(-cents)}`;
  return 'em dia';
}

/** Só gasto ou estorno se rateia. */
export function isSplittable(annotation: IAnnotation): boolean {
  return annotation.classification === 'EXPENSE' || annotation.classification === 'REFUND';
}
