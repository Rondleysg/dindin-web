import { formatCents, formatShortDate } from '@shared/lib/format';
import { type IBillPayment, type IBillSummary } from './cards-api';

export const BILL_STATE_LABEL = {
  CLOSED: 'fechada',
  OPEN: 'aberta',
  FUTURE: 'futura',
} as const;

const PAYMENT_TONE: Record<IBillPayment, 'positive' | 'brand' | 'negative' | 'neutral'> = {
  PAID: 'positive',
  PARTIAL: 'brand',
  UNPAID: 'neutral',
  OVERDUE: 'negative',
};

/** Como a fatura está, numa linha: "paga", "pago R$ 100 de R$ 300", "vence 10/12". */
export function billStatus(bill: IBillSummary): {
  readonly label: string;
  readonly tone: 'positive' | 'brand' | 'negative' | 'neutral';
} {
  if (bill.state === 'OPEN')
    return { label: `fecha ${formatShortDate(bill.closeDate)}`, tone: 'neutral' };
  if (bill.state === 'FUTURE') return { label: 'futura', tone: 'neutral' };
  const payment = bill.payment ?? 'UNPAID';
  const paid = bill.paidCents ?? 0;
  const labels: Record<IBillPayment, string> = {
    PAID: 'paga',
    PARTIAL: `pago ${formatCents(paid)} de ${formatCents(bill.totalCents)}`,
    UNPAID: `vence ${formatShortDate(bill.dueDate)}`,
    OVERDUE: paid > 0 ? `atrasada · pago ${formatCents(paid)}` : 'atrasada',
  };
  return { label: labels[payment], tone: PAYMENT_TONE[payment] };
}

/** Os encargos da fatura, com nome de gente. */
export const CHARGE_LABEL: Readonly<Record<string, string>> = {
  IOF: 'IOF',
  LATE_PAYMENT_FEE: 'multa por atraso',
  LATE_PAYMENT_INTEREST: 'juros de mora',
  LATE_PAYMENT_REMUNERATIVE_INTEREST: 'juros remuneratórios',
  REVOLVING_INTEREST: 'juros do rotativo',
  OTHER: 'outros encargos',
};
