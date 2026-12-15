import { formatShortMonth } from '@shared/lib/format';
import { type IAmountMonth } from '@shared/ui/charts';
import { occurrenceLabel } from './recurrence-labels';
import { type IOccurrence, type IRecurrence } from './recurrences-api';

/** Encerrada: o último mês já passou. */
export function isEnded(recurrence: IRecurrence, currentMonth: string): boolean {
  return recurrence.endMonth !== null && recurrence.endMonth < currentMonth;
}

/** O gasto que veio acima do esperado, além da tolerância. A receita nunca: entrar mais é bom. */
export function isHigh(recurrence: IRecurrence, occurrence: IOccurrence): boolean {
  return (
    recurrence.kind === 'EXPENSE' &&
    occurrence.status === 'SEEN' &&
    occurrence.amountCents > recurrence.amountCents * (1 + recurrence.tolerancePercent / 100)
  );
}

/** As ocorrências da recorrente como barras, do mês mais antigo ao mais novo. */
export function amountHistoryOf(
  recurrence: IRecurrence,
  currentYear: string,
): readonly IAmountMonth[] {
  return [...recurrence.occurrences]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((occurrence) => ({
      month: occurrence.month,
      name: formatShortMonth(occurrence.month, currentYear),
      status:
        occurrence.status === 'SEEN'
          ? 'done'
          : occurrence.status === 'MISSED'
            ? 'missed'
            : occurrence.late
              ? 'late'
              : 'due',
      cents: occurrence.amountCents,
      high: isHigh(recurrence, occurrence),
      text: occurrenceLabel(occurrence, recurrence.kind).text,
    }));
}

/** A cobrança mais recente que veio acima do esperado: o valor e o mês, para o "subiu para". */
export function lastRise(
  recurrence: IRecurrence,
): { readonly cents: number; readonly month: string } | null {
  const rise = [...recurrence.occurrences]
    .sort((a, b) => b.month.localeCompare(a.month))
    .find((occurrence) => occurrence.status === 'SEEN');
  return rise && isHigh(recurrence, rise) ? { cents: rise.amountCents, month: rise.month } : null;
}
