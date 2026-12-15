import { daysBetween, formatCents, formatShortDate, plural, toCivilDate } from '@shared/lib/format';
import { type Status } from '@shared/ui/status-tones';
import { type IBillSummary } from './cards-api';

export const BILL_STATE_LABEL = {
  CLOSED: 'fechada',
  OPEN: 'aberta',
  FUTURE: 'futura',
} as const;

/** Limite do cartão: atenção a partir de 80% usado, ruim a partir de 100%. */
export const LIMIT_THRESHOLDS = { attention: 0.8, bad: 1 } as const;

/** Até quantos dias antes do vencimento a fatura vira aviso. */
export const DUE_SOON_DAYS = 5;

/** O que ainda falta pagar de uma fatura: a fechada sem pagar e a aberta. A futura fica de fora. */
export function remainingOf(bill: IBillSummary): number {
  if (bill.state === 'FUTURE') return 0;
  if (bill.state === 'OPEN') return Math.max(0, bill.totalCents);
  if (bill.payment === 'PAID') return 0;
  return Math.max(0, bill.totalCents - (bill.paidCents ?? 0));
}

/** `fecha amanhã`, `fecha em 13 dias`. */
function inDays(verb: string, civil: string, today: string): string {
  const days = daysBetween(today, civil);
  if (days === 0) return `${verb} hoje`;
  if (days === 1) return `${verb} amanhã`;
  return days > 1 ? `${verb} em ${days} dias` : `${verb} ${formatShortDate(civil)}`;
}

/**
 * Como a fatura está, numa etiqueta: "paga", "vence em 3 dias", "falta R$ 200,00",
 * "atrasada há 4 dias", "fecha em 13 dias". O status diz a cor e o ícone.
 */
export function billStatus(
  bill: IBillSummary,
  today: string = toCivilDate(),
): { readonly label: string; readonly status: Status } {
  if (bill.state === 'OPEN')
    return { label: inDays('fecha', bill.closeDate, today), status: 'neutral' };
  if (bill.state === 'FUTURE') return { label: 'futura', status: 'projected' };
  const payment = bill.payment ?? 'UNPAID';
  if (payment === 'PAID') return { label: 'paga', status: 'good' };
  const late = daysBetween(bill.dueDate, today);
  // O banco (pela API) diz se atrasou; a conta dos dias é só para a frase.
  if (payment === 'OVERDUE') {
    return { label: `atrasada há ${plural(Math.max(1, late), 'dia', 'dias')}`, status: 'bad' };
  }
  if (payment === 'PARTIAL') {
    return { label: `falta ${formatCents(remainingOf(bill))}`, status: 'attention' };
  }
  const soon = -late <= DUE_SOON_DAYS;
  return { label: inDays('vence', bill.dueDate, today), status: soon ? 'attention' : 'neutral' };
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
