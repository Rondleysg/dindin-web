import {
  type IActiveInvestment,
  type IClosedInvestment,
  type IInvestmentOverview,
} from '@features/investments/investments-api';

export function activeInvestment(overrides: Partial<IActiveInvestment> = {}): IActiveInvestment {
  return {
    id: 'inv-cdb',
    name: 'CDB Banco Azul',
    type: 'FIXED_INCOME',
    subtype: 'CDB',
    institution: 'Banco Azul',
    issuer: 'Banco Azul',
    balanceCents: 1_050_000,
    investedCents: 1_000_000,
    profitCents: 50_000,
    rate: 110,
    rateType: 'CDI',
    fixedAnnualRate: null,
    lastMonthRate: null,
    lastTwelveMonthsRate: null,
    purchaseDate: '2026-06-01',
    dueDate: '2028-06-01',
    transactions: [],
    ...overrides,
  };
}

export function closedInvestment(overrides: Partial<IClosedInvestment> = {}): IClosedInvestment {
  return {
    id: 'inv-old',
    name: 'CDB Banco Verde',
    type: 'FIXED_INCOME',
    subtype: 'CDB',
    institution: 'Banco Verde',
    rate: 100,
    rateType: 'CDI',
    fixedAnnualRate: null,
    investedCents: 200_000,
    receivedCents: 201_500,
    chargesCents: 300,
    profitCents: 1_500,
    openedOn: '2026-03-01',
    closedOn: '2026-05-01',
    days: 61,
    transactions: [],
    ...overrides,
  };
}

export function investmentOverview(
  overrides: Partial<IInvestmentOverview> = {},
): IInvestmentOverview {
  return {
    totalCents: 1_550_000,
    investedCents: 1_000_000,
    profitCents: 50_000,
    profitKnown: 'SOME',
    byType: [
      { key: 'CDB', cents: 1_050_000 },
      { key: 'TREASURY', cents: 500_000 },
    ],
    byInstitution: [
      { name: 'Banco Azul', cents: 1_050_000 },
      { name: 'Banco Roxo', cents: 500_000 },
    ],
    evolution: [
      { date: '2026-12-01', cents: 1_500_000 },
      { date: '2026-12-08', cents: 1_550_000 },
    ],
    yieldSince: {
      from: '2026-12-01',
      to: '2026-12-08',
      cents: 4_200,
      scope: 'INVESTMENTS',
      count: 2,
    },
    month: {
      month: '2026-12',
      appliedCents: 45_800,
      withdrawnCents: 0,
      chargesCents: 0,
      moves: [
        {
          investmentId: 'inv-tesouro',
          name: 'Tesouro Selic 2029',
          type: 'BUY',
          date: '2026-12-03',
          amountCents: 45_800,
          netAmountCents: null,
          chargesCents: 0,
        },
      ],
    },
    realized: { profitCents: 1_500, chargesCents: 300, count: 1 },
    active: [
      activeInvestment(),
      activeInvestment({
        id: 'inv-tesouro',
        name: 'Tesouro Selic 2029',
        type: 'SECURITY',
        subtype: 'TREASURY',
        institution: 'Banco Roxo',
        balanceCents: 500_000,
        investedCents: null,
        profitCents: null,
        rate: 100,
        rateType: 'SELIC',
        dueDate: '2029-03-01',
      }),
    ],
    reserves: [],
    closed: [closedInvestment()],
    axis: 'NOW',
    ...overrides,
  };
}
