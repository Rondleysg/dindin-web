import { daysBetween, formatShortDate, plural } from '@shared/lib/format';
import { type ICardTotals } from './card-totals';

/**
 * As frases-conclusão dos cartões. Recebem o formatador de dinheiro, que já
 * respeita o modo "ocultar valores".
 */
type Money = (cents: number) => string;

/** `vence em 3 dias`, `vence hoje`, `vence amanhã`, `vence 10/01` (mais de uma semana). */
export function dueIn(dueDate: string, today: string): string {
  const days = daysBetween(today, dueDate);
  if (days === 0) return 'vence hoje';
  if (days === 1) return 'vence amanhã';
  if (days > 1 && days <= 7) return `vence em ${days} dias`;
  return `vence ${formatShortDate(dueDate)}`;
}

/** O que diz o destaque "a pagar": o atraso, se houver; senão, a próxima a vencer. */
export function toPayConclusion(totals: ICardTotals, money: Money, today: string): string {
  if (totals.overdue.length > 0) {
    const bills = plural(totals.overdue.length, 'fatura atrasada', 'faturas atrasadas');
    return `${bills}: ${money(totals.overdueCents)}`;
  }
  if (!totals.next) return 'nada a pagar agora';
  const { card, bill, cents } = totals.next;
  const when = dueIn(bill.dueDate, today).replace(/^vence /, '');
  return `a próxima vence ${when}: ${money(cents)} no ${card.name}`;
}
