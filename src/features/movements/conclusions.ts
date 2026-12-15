import { formatMonth, formatShortDate, plural } from '@shared/lib/format';
import { type IMovementDaySummary } from './movements-api';

/**
 * As frases-conclusão do extrato. Recebem o formatador de dinheiro, que já
 * respeita o modo "ocultar valores".
 */
type Money = (cents: number) => string;

/** O que diz o calendário: o dia escolhido, ou o dia mais caro do mês. */
export function heatmapConclusion(
  days: readonly IMovementDaySummary[],
  month: string,
  selected: string | null,
  money: Money,
): string {
  if (selected) {
    const day = days.find((item) => item.date === selected);
    if (!day || day.count === 0) return `${formatShortDate(selected)}: nenhum lançamento`;
    return `${formatShortDate(selected)}: saiu ${money(day.outCents)} em ${plural(day.count, 'lançamento', 'lançamentos')}`;
  }
  const top = days.reduce<IMovementDaySummary | null>(
    (best, day) => (day.outCents > 0 && (!best || day.outCents > best.outCents) ? day : best),
    null,
  );
  if (!top) return `nenhuma saída em ${formatMonth(month).replace(/ de \d{4}$/, '')}`;
  return `o dia mais caro foi ${formatShortDate(top.date)}: ${money(top.outCents)}`;
}
