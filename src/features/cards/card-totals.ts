import { remainingOf } from './bill-labels';
import { type IBillSummary, type ICard, cardLabel } from './cards-api';

export interface IBillDue {
  readonly card: ICard;
  readonly bill: IBillSummary;
  /** O que falta pagar dela. */
  readonly cents: number;
}

export interface ICardTotals {
  /** Fechadas sem pagar (o que falta delas) mais as abertas. */
  readonly toPayCents: number;
  readonly closedCents: number;
  readonly openCents: number;
  /** A parte de cada cartão no "a pagar", do maior para o menor, sem os zerados. */
  readonly byCard: readonly {
    readonly id: string;
    readonly label: string;
    readonly cents: number;
  }[];
  readonly limitCents: number;
  readonly usedCents: number;
  /** Cartões sem limite informado: ficam fora da conta do limite. */
  readonly withoutLimit: number;
  /** A próxima fatura a vencer, de hoje em diante, com algo a pagar. */
  readonly next: IBillDue | null;
  readonly overdue: readonly IBillDue[];
  readonly overdueCents: number;
  /** De quando a quando as abertas fecham. */
  readonly openCloses: { readonly from: string; readonly to: string } | null;
}

/** As contas da lista de cartões, a partir da fatura aberta e da última fechada de cada um. */
export function cardTotals(cards: readonly ICard[]): ICardTotals {
  const dues: IBillDue[] = cards.flatMap((card) =>
    [card.lastClosedBill, card.openBill].flatMap((bill) =>
      bill ? [{ card, bill, cents: remainingOf(bill) }] : [],
    ),
  );
  const pending = dues.filter((due) => due.cents > 0);
  const closed = pending.filter((due) => due.bill.state === 'CLOSED');
  const open = pending.filter((due) => due.bill.state === 'OPEN');
  const overdue = closed.filter((due) => due.bill.payment === 'OVERDUE');
  const next =
    pending
      .filter((due) => !overdue.includes(due))
      .sort((a, b) => a.bill.dueDate.localeCompare(b.bill.dueDate) || b.cents - a.cents)[0] ?? null;
  const sum = (list: readonly IBillDue[]): number => list.reduce((acc, due) => acc + due.cents, 0);
  const withLimit = cards.filter((card) => card.limitCents !== null && card.limitCents > 0);
  const closes = cards.flatMap((card) => (card.openBill ? [card.openBill.closeDate] : [])).sort();

  return {
    toPayCents: sum(pending),
    closedCents: sum(closed),
    openCents: sum(open),
    byCard: cards
      .map((card) => ({
        id: card.id,
        label: cardLabel(card),
        cents: sum(pending.filter((due) => due.card.id === card.id)),
      }))
      .filter((part) => part.cents > 0)
      .sort((a, b) => b.cents - a.cents),
    limitCents: withLimit.reduce((acc, card) => acc + (card.limitCents ?? 0), 0),
    usedCents: withLimit.reduce((acc, card) => acc + (card.usedCents ?? 0), 0),
    withoutLimit: cards.length - withLimit.length,
    next,
    overdue,
    overdueCents: sum(overdue),
    openCloses: closes.length > 0 ? { from: closes[0]!, to: closes.at(-1)! } : null,
  };
}

/** A data em que vence a próxima fatura de um cartão: a fechada sem pagar ou, sem ela, a aberta. */
export function nextDueOf(card: ICard): string {
  const closed = card.lastClosedBill;
  if (closed && remainingOf(closed) > 0) return closed.dueDate;
  return card.openBill?.dueDate ?? '9999-12-31';
}
