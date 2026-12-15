import { formatCents } from '@shared/lib/format';
import { type Status } from '@shared/ui/status-badge';
import {
  type ILoan,
  type ILoanFrequency,
  type ILoanInstallmentStatus,
  type ILoanSituation,
} from './loans-api';

export const FREQUENCY_LABEL: Record<ILoanFrequency, string> = {
  WEEKLY: 'semanais',
  BIWEEKLY: 'quinzenais',
  MONTHLY: 'mensais',
};

export const FREQUENCY_OPTION: Record<ILoanFrequency, string> = {
  WEEKLY: 'toda semana',
  BIWEEKLY: 'a cada 15 dias',
  MONTHLY: 'todo mês',
};

export const SITUATION: Record<
  ILoanSituation,
  {
    readonly label: string;
    readonly tone: 'neutral' | 'positive' | 'negative' | 'brand';
    /** O significado, para o `StatusBadge`. */
    readonly status: Status;
  }
> = {
  ON_TIME: { label: 'em dia', tone: 'positive', status: 'good' },
  OVERDUE: { label: 'em atraso', tone: 'negative', status: 'bad' },
  PAID_OFF: { label: 'quitado', tone: 'brand', status: 'good' },
  LOST: { label: 'perdido', tone: 'neutral', status: 'neutral' },
};

export const INSTALLMENT_STATUS: Record<ILoanInstallmentStatus, string> = {
  PAID: 'paga',
  PARTIAL: 'parcial',
  OVERDUE: 'atrasada',
  PENDING: 'a vencer',
};

/** "R$ 1.000,00 em 10× semanais de R$ 130,00". */
export function contractLabel(loan: ILoan): string {
  return `${formatCents(loan.principalCents)} em ${loan.installmentsCount}× ${
    FREQUENCY_LABEL[loan.frequency]
  } de ${formatCents(loan.installmentCents)}`;
}

/** "Bia · R$ 1.000,00 em 10×", para escolher um empréstimo numa lista. */
export function loanOptionLabel(loan: ILoan): string {
  return `${loan.personName} · ${formatCents(loan.principalCents)} em ${loan.installmentsCount}×`;
}

/** "3,52% ao mês", ou o aviso de que não dá para calcular. */
export function rateLabel(percent: number | null): string {
  if (percent === null) return 'taxa fora da conta';
  return `${percent.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}% ao mês`;
}
