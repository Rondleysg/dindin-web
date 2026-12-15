import { api } from '@shared/lib/api-client';

export type ILoanFrequency = 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY';
export type ILoanSituation = 'ON_TIME' | 'OVERDUE' | 'PAID_OFF' | 'LOST';
export type ILoanInstallmentStatus = 'PAID' | 'PARTIAL' | 'OVERDUE' | 'PENDING';

/** O contrato visto como investimento: não muda com os recebimentos. */
export interface ILoanReturns {
  readonly totalExpectedCents: number;
  readonly expectedProfitCents: number;
  readonly returnPercent: number;
  /** `null` quando não dá para calcular. */
  readonly monthlyRatePercent: number | null;
  readonly annualRatePercent: number | null;
  readonly monthlyIncomeCents: number;
  readonly monthlyProfitCents: number;
}

export interface ILoanProgress {
  readonly situation: ILoanSituation;
  readonly receivedCents: number;
  readonly realizedProfitCents: number;
  readonly recoveredPrincipalCents: number;
  readonly capitalAtRiskCents: number;
  readonly remainingCents: number;
  readonly lossCents: number;
  readonly paidInstallmentsCount: number;
  readonly remainingInstallmentsCount: number;
  readonly overdueInstallmentsCount: number;
  readonly overdueCents: number;
  readonly nextDue: {
    readonly number: number;
    readonly dueDate: string;
    readonly amountCents: number;
  } | null;
  readonly lastPaymentOn: string | null;
}

export interface ILoan {
  readonly id: string;
  readonly personId: string;
  readonly personName: string;
  readonly principalCents: number;
  readonly installmentCents: number;
  readonly installmentsCount: number;
  readonly frequency: ILoanFrequency;
  readonly lentOn: string;
  readonly firstDueDate: string;
  readonly lastDueDate: string;
  /** Como a pessoa aparece no extrato; `null` = o nome dela. */
  readonly contains: string | null;
  readonly note: string | null;
  /** O que foi recebido antes do Dindin, sem lançamento no extrato. */
  readonly priorPayments: readonly ILoanPriorPayment[];
  readonly status: 'ACTIVE' | 'WRITTEN_OFF';
  readonly writtenOffOn: string | null;
  readonly returns: ILoanReturns;
  readonly progress: ILoanProgress;
}

export interface ILoanPriorPayment {
  readonly date: string;
  readonly amountCents: number;
}

export interface ILoanInstallment {
  readonly number: number;
  readonly dueDate: string;
  readonly amountCents: number;
  readonly paidCents: number;
  readonly status: ILoanInstallmentStatus;
}

export interface ILoanMovement {
  readonly movementId: string;
  readonly date: string;
  readonly amountCents: number;
  readonly description: string;
  /** Reconhecido pelo Dindin e ainda não confirmado. */
  readonly toReview: boolean;
  /** Num Pix dividido, o valor inteiro recebido; `amountCents` é só a parte do empréstimo. */
  readonly receivedCents?: number | null;
}

export interface ILoanDetail {
  readonly loan: ILoan;
  readonly installments: readonly ILoanInstallment[];
  readonly payments: readonly ILoanMovement[];
  readonly disbursements: readonly ILoanMovement[];
}

export interface ILoanPeriodFlow {
  readonly expectedCents: number;
  readonly expectedProfitCents: number;
  readonly receivedCents: number;
  readonly receivedProfitCents: number;
  readonly outstandingCents: number;
}

export interface ILoanPortfolio {
  readonly totals: {
    readonly loansCount: number;
    readonly activeLoansCount: number;
    readonly lentCents: number;
    readonly activeCapitalCents: number;
    readonly receivedCents: number;
    readonly realizedProfitCents: number;
    readonly expectedProfitCents: number;
    readonly profitToReceiveCents: number;
    readonly remainingCents: number;
    readonly capitalAtRiskCents: number;
    readonly overdueCents: number;
    readonly overdueLoansCount: number;
    readonly lossCents: number;
    readonly netProfitCents: number;
    readonly averageMonthlyRatePercent: number | null;
    readonly monthlyIncomeCents: number;
    readonly monthlyProfitCents: number;
  };
  readonly currentMonth: ILoanPeriodFlow & { readonly month: string };
  readonly currentWeek: ILoanPeriodFlow & { readonly from: string; readonly to: string };
  readonly monthly: readonly (ILoanPeriodFlow & { readonly month: string })[];
  readonly byPerson: readonly {
    readonly personId: string;
    readonly personName: string;
    readonly loansCount: number;
    readonly activeLoansCount: number;
    readonly lentCents: number;
    readonly receivedCents: number;
    readonly realizedProfitCents: number;
    readonly remainingCents: number;
    readonly overdueCents: number;
    readonly lossCents: number;
  }[];
}

export interface ILoanTerms {
  readonly principalCents: number;
  readonly installmentCents: number;
  readonly installmentsCount: number;
  readonly frequency: ILoanFrequency;
  readonly lentOn: string;
  readonly firstDueDate: string;
}

export interface ILoanInput extends ILoanTerms {
  readonly personId: string;
  readonly contains: string | null;
  readonly note: string | null;
}

export async function listLoans(personId?: string): Promise<readonly ILoan[]> {
  const searchParams = personId ? { personId } : undefined;
  return (await api.get<{ loans: ILoan[] }>('/loans', { searchParams })).loans;
}

export function getLoan(id: string): Promise<ILoanDetail> {
  return api.get(`/loans/${encodeURIComponent(id)}`);
}

export async function getPortfolio(): Promise<ILoanPortfolio> {
  return (await api.get<{ portfolio: ILoanPortfolio }>('/loans/portfolio')).portfolio;
}

export async function previewLoan(terms: ILoanTerms): Promise<ILoanReturns> {
  return (await api.post<{ returns: ILoanReturns }>('/loans/preview', terms)).returns;
}

export async function createLoan(input: ILoanInput): Promise<ILoan> {
  return (await api.post<{ loan: ILoan }>('/loans', input)).loan;
}

export async function updateLoan(id: string, input: Partial<ILoanInput>): Promise<ILoan> {
  return (await api.patch<{ loan: ILoan }>(`/loans/${encodeURIComponent(id)}`, input)).loan;
}

export function deleteLoan(id: string): Promise<void> {
  return api.delete(`/loans/${encodeURIComponent(id)}`);
}

export async function writeOffLoan(id: string): Promise<ILoan> {
  return (await api.post<{ loan: ILoan }>(`/loans/${encodeURIComponent(id)}/write-off`, {})).loan;
}

export async function reactivateLoan(id: string): Promise<ILoan> {
  return (await api.delete<{ loan: ILoan }>(`/loans/${encodeURIComponent(id)}/write-off`)).loan;
}
