import { formatShortDate } from '@shared/lib/format';
import { type IOccurrence, type IRecurrenceKind } from './recurrences-api';

export const KIND_COPY: Record<
  IRecurrenceKind,
  {
    readonly tab: string;
    readonly singular: string;
    readonly create: string;
    readonly empty: string;
  }
> = {
  EXPENSE: {
    tab: 'assinaturas',
    singular: 'assinatura',
    create: 'nova assinatura',
    empty: 'nenhuma assinatura ainda. cadastre abaixo o que cobra todo mês.',
  },
  INCOME: {
    tab: 'receitas',
    singular: 'receita',
    create: 'nova receita recorrente',
    empty: 'nenhuma receita recorrente ainda. cadastre abaixo o salário ou o que entra todo mês.',
  },
};

export type IOccurrenceTone = 'positive' | 'negative' | 'neutral';

/** O que aconteceu com a ocorrência, numa frase curta, e o tom da etiqueta. */
export function occurrenceLabel(
  occurrence: IOccurrence,
  kind: IRecurrenceKind,
): { readonly text: string; readonly tone: IOccurrenceTone } {
  if (occurrence.status === 'SEEN') {
    const verb = kind === 'EXPENSE' ? 'cobrada' : 'chegou';
    return { text: `${verb} em ${formatShortDate(occurrence.date!)}`, tone: 'positive' };
  }
  if (occurrence.status === 'MISSED') return { text: 'não veio', tone: 'negative' };
  if (occurrence.late) {
    return { text: `atrasada, era ${formatShortDate(occurrence.expectedDate)}`, tone: 'negative' };
  }
  return { text: `prevista para ${formatShortDate(occurrence.expectedDate)}`, tone: 'neutral' };
}
