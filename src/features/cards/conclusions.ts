import { daysBetween, formatShortDate, plural } from '@shared/lib/format';
import { billStatus, remainingOf } from './bill-labels';
import { BILL_PART_LABEL, type IBillComposition } from './bill-composition';
import { type ICardTotals } from './card-totals';
import { type IBillSummary } from './cards-api';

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

/** A maior fatia da fatura: "metade é parcela antiga", "62% é à vista", "tudo à vista". */
export function compositionConclusion(composition: IBillComposition): string | null {
  const [top] = [...composition.parts].sort((a, b) => b.cents - a.cents);
  if (!top || composition.spentCents <= 0) return null;
  const share = top.cents / composition.spentCents;
  const label = BILL_PART_LABEL[top.key];
  if (share >= 0.995) return top.key === 'ONE_OFF' ? 'tudo à vista' : `tudo é ${label}`;
  if (share >= 0.45 && share <= 0.55) return `metade é ${label}`;
  return `${Math.round(share * 100)}% é ${label}`;
}

/** O que diz o destaque da fatura, pelo estado dela. */
export function billConclusion(bill: IBillSummary, money: Money, today: string): string {
  if (bill.state === 'FUTURE') return `${money(bill.totalCents)} já lançado ou previsto`;
  if (bill.state === 'CLOSED' && bill.payment === 'PARTIAL') {
    return `falta pagar ${money(remainingOf(bill))}`;
  }
  if (bill.state === 'CLOSED' && (bill.payment ?? 'UNPAID') === 'UNPAID') {
    return dueIn(bill.dueDate, today);
  }
  return billStatus(bill, today).label;
}
