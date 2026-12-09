import {
  type ILoan,
  type ILoanDetail,
  type ILoanPeriodFlow,
  type ILoanPortfolio,
} from '@features/loans/loans-api';
import { ANA } from './open-finance-fixtures';

/** R$ 1.000 em 10× mensais de R$ 130, com 2 pagas e 1 atrasada. */
export function loan(overrides: Partial<ILoan> = {}): ILoan {
  return {
    id: 'loan-ana',
    personId: ANA.id,
    personName: ANA.name,
    principalCents: 100_000,
    installmentCents: 13_000,
    installmentsCount: 10,
    frequency: 'MONTHLY',
    lentOn: '2026-08-05',
    firstDueDate: '2026-09-05',
    lastDueDate: '2027-06-05',
    contains: null,
    note: null,
    priorPayments: [],
    status: 'ACTIVE',
    writtenOffOn: null,
    returns: {
      totalExpectedCents: 130_000,
      expectedProfitCents: 30_000,
      returnPercent: 30,
      monthlyRatePercent: 4.97,
      annualRatePercent: 79.08,
      monthlyIncomeCents: 13_000,
      monthlyProfitCents: 3_000,
    },
    progress: {
      situation: 'OVERDUE',
      receivedCents: 26_000,
      realizedProfitCents: 6_000,
      recoveredPrincipalCents: 20_000,
      capitalAtRiskCents: 74_000,
      remainingCents: 104_000,
      lossCents: 0,
      paidInstallmentsCount: 2,
      remainingInstallmentsCount: 8,
      overdueInstallmentsCount: 1,
      overdueCents: 13_000,
      nextDue: { number: 3, dueDate: '2026-11-05', amountCents: 13_000 },
      lastPaymentOn: '2026-10-05',
    },
    ...overrides,
  };
}

export function loanDetail(overrides: Partial<ILoanDetail> = {}): ILoanDetail {
  return {
    loan: loan(),
    installments: [
      { number: 1, dueDate: '2026-09-05', amountCents: 13_000, paidCents: 13_000, status: 'PAID' },
      { number: 2, dueDate: '2026-10-05', amountCents: 13_000, paidCents: 13_000, status: 'PAID' },
      { number: 3, dueDate: '2026-11-05', amountCents: 13_000, paidCents: 0, status: 'OVERDUE' },
      { number: 4, dueDate: '2026-12-05', amountCents: 13_000, paidCents: 0, status: 'PENDING' },
    ],
    payments: [
      {
        movementId: 'mov-p2',
        date: '2026-10-05',
        amountCents: 13_000,
        description: 'PIX ANA PARCELA',
        toReview: true,
      },
      {
        movementId: 'mov-p1',
        date: '2026-09-05',
        amountCents: 13_000,
        description: 'PIX ANA',
        toReview: false,
      },
    ],
    disbursements: [],
    ...overrides,
  };
}

const flow = (overrides: Partial<ILoanPeriodFlow> = {}): ILoanPeriodFlow => ({
  expectedCents: 13_000,
  expectedProfitCents: 3_000,
  receivedCents: 0,
  receivedProfitCents: 0,
  outstandingCents: 13_000,
  ...overrides,
});

export function portfolio(overrides: Partial<ILoanPortfolio> = {}): ILoanPortfolio {
  return {
    totals: {
      loansCount: 1,
      activeLoansCount: 1,
      lentCents: 100_000,
      activeCapitalCents: 100_000,
      receivedCents: 26_000,
      realizedProfitCents: 6_000,
      expectedProfitCents: 30_000,
      profitToReceiveCents: 24_000,
      remainingCents: 104_000,
      capitalAtRiskCents: 74_000,
      overdueCents: 13_000,
      overdueLoansCount: 1,
      lossCents: 0,
      netProfitCents: 6_000,
      averageMonthlyRatePercent: 4.97,
      monthlyIncomeCents: 13_000,
      monthlyProfitCents: 3_000,
    },
    currentMonth: { month: '2026-12', ...flow() },
    currentWeek: { from: '2026-12-07', to: '2026-12-13', ...flow({ expectedCents: 0 }) },
    monthly: [
      { month: '2026-11', ...flow() },
      { month: '2026-12', ...flow({ receivedCents: 13_000 }) },
    ],
    byPerson: [],
    ...overrides,
  };
}
