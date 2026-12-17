import { toCivilDate } from '@shared/lib/format';
import { type IDashboard, type IMonthSummary } from '@features/dashboard/dashboard-api';
import { type IOccurrence, type IRecurrence } from '@features/recurrences/recurrences-api';
import {
  type IBalance,
  type IMonthItem,
  type IPerson,
  type IPersonMonth,
} from '@features/people/people-api';
import { type IConnection } from '@features/connections/connections-api';
import {
  type IMovement,
  type IMovementPage,
  type IMovementSummary,
} from '@features/movements/movements-api';
import { type IAccountListItem } from '@features/accounts/accounts-api';
import {
  type IBillDetail,
  type IBillSummary,
  type ICard,
  type IPurchase,
} from '@features/cards/cards-api';
import {
  type IAnnotation,
  type ICategory,
  type IRule,
} from '@features/classification/classification-api';

export const CHECKING = {
  id: 'acc-checking',
  type: 'BANK',
  subtype: 'CHECKING_ACCOUNT',
  name: 'GOLD Conta Corrente',
  numberLast4: '2350',
  balanceCents: 8672760,
  currencyCode: 'BRL',
  credit: null,
} as const;

export const CARD = {
  id: 'acc-card',
  type: 'CREDIT',
  subtype: 'CREDIT_CARD',
  name: 'UNICLASS BLACK',
  numberLast4: '9437',
  balanceCents: -201240,
  currencyCode: 'BRL',
  credit: {
    brand: 'MASTERCARD',
    limitCents: 30000000,
    availableCents: 29798760,
    closeDate: '2026-12-07',
    dueDate: '2026-12-12',
  },
} as const;

export function connection(overrides: Partial<IConnection> = {}): IConnection {
  return {
    id: 'conn-1',
    itemId: 'da275690-cb5e-454f-ac6d-42f51616121e',
    institution: { name: 'Pluggy Bank', imageUrl: null, primaryColor: 'ef294b' },
    isOpenFinance: false,
    isSandbox: true,
    status: 'UPDATED',
    consentExpiresAt: null,
    providerUpdatedAt: '2026-12-07T16:29:37.000Z',
    lastSyncAt: '2026-12-07T17:00:00.000Z',
    lastSyncError: null,
    isSyncing: false,
    alerts: [],
    accounts: [CHECKING, CARD],
    ...overrides,
  };
}

let sequence = 0;

export function movement(overrides: Partial<IMovement> = {}): IMovement {
  sequence += 1;
  return {
    id: `mov-${sequence}`,
    accountId: CHECKING.id,
    date: '2026-12-05',
    amountCents: -80000,
    description: 'CONDOMINIO EDIFICIO SOLAR',
    status: 'POSTED',
    method: 'OTHER',
    counterpartyName: null,
    installment: null,
    billId: null,
    isManual: false,
    annotation: annotation(),
    split: null,
    purchase: null,
    ...overrides,
  };
}

export function annotation(overrides: Partial<IAnnotation> = {}): IAnnotation {
  return {
    classification: 'EXPENSE',
    classificationSource: 'DEFAULT',
    categoryId: null,
    categorySource: null,
    ruleId: null,
    linkedMovementId: null,
    personId: null,
    personSource: null,
    loanId: null,
    loanSource: null,
    recurrenceId: null,
    recurrenceMonth: null,
    needsReview: false,
    ...overrides,
  };
}

export const FOOD: ICategory = {
  id: 'cat-food',
  name: 'Alimentação',
  kind: 'EXPENSE',
  color: '#F97316',
  archived: false,
};
export const MARKET: ICategory = {
  id: 'cat-market',
  name: 'Mercado',
  kind: 'EXPENSE',
  color: '#84CC16',
  archived: false,
};
export const SALARY: ICategory = {
  id: 'cat-salary',
  name: 'Salário',
  kind: 'INCOME',
  color: '#16A34A',
  archived: false,
};
export const CATEGORIES: readonly ICategory[] = [FOOD, MARKET, SALARY];

export const WALLET: IAccountListItem = {
  id: 'acc-wallet',
  origin: 'MANUAL',
  institution: null,
  type: 'BANK',
  subtype: 'CASH',
  name: 'Carteira',
  numberLast4: null,
  balanceCents: 5000,
  currencyCode: 'BRL',
  credit: null,
};

/** As contas como `GET /accounts` as devolve. */
export const ACCOUNTS: readonly IAccountListItem[] = [
  { ...CHECKING, origin: 'PROVIDER', institution: 'Pluggy Bank' },
  { ...CARD, origin: 'PROVIDER', institution: 'Pluggy Bank' },
];

export function rule(overrides: Partial<IRule> = {}): IRule {
  return {
    id: 'rule-1',
    field: 'DESCRIPTION',
    contains: 'PADARIA',
    direction: 'OUT',
    classification: null,
    categoryId: FOOD.id,
    personId: null,
    createdAt: '2026-12-08T10:00:00.000Z',
    ...overrides,
  };
}

export function movementSummary(overrides: Partial<IMovementSummary> = {}): IMovementSummary {
  return { inCents: 0, outCents: 0, count: 0, days: [], axis: 'MOVEMENT_DATE', ...overrides };
}

export function movementPage(
  items: readonly IMovement[],
  overrides: Partial<IMovementPage> = {},
): IMovementPage {
  return { items, page: 1, pageSize: 50, total: items.length, ...overrides };
}

export function billSummary(overrides: Partial<IBillSummary> = {}): IBillSummary {
  return {
    month: '2026-12',
    state: 'CLOSED',
    source: 'BANK',
    closeDate: '2026-12-03',
    dueDate: '2026-12-10',
    totalCents: 30000,
    itemsCents: 30000,
    minimumCents: 4500,
    charges: [],
    paidCents: 30000,
    payment: 'PAID',
    movementCount: 2,
    projectedCount: 0,
    expectedCount: 0,
    ...overrides,
  };
}

export const OPEN_BILL = billSummary({
  month: '2027-01',
  state: 'OPEN',
  source: 'DERIVED',
  closeDate: '2027-01-03',
  dueDate: '2027-01-10',
  totalCents: 45000,
  itemsCents: 45000,
  minimumCents: null,
  paidCents: null,
  payment: null,
  movementCount: 1,
  projectedCount: 1,
});

export function card(overrides: Partial<ICard> = {}): ICard {
  return {
    id: CARD.id,
    name: CARD.name,
    numberLast4: CARD.numberLast4,
    institution: { name: 'Pluggy Bank', imageUrl: null, primaryColor: null },
    brand: 'MASTERCARD',
    limitCents: 100000,
    availableCents: 55000,
    usedCents: 45000,
    openBill: OPEN_BILL,
    lastClosedBill: billSummary(),
    ...overrides,
  };
}

/** Uma compra em 3x vista a partir da 2ª: a 2ª é real, a 3ª é projetada. */
export const TV_PURCHASE: IPurchase = {
  key: 'purchase-tv',
  description: 'LOJA DE TV',
  purchaseDate: '2026-11-20',
  totalInstallments: 3,
  isRefund: false,
  isRefunded: false,
  estimatedTotalCents: -45000,
  installments: [
    { number: 2, month: '2027-01', amountCents: -15000, kind: 'REAL', movementId: 'mov-tv-2' },
    { number: 3, month: '2027-02', amountCents: -15000, kind: 'PROJECTED', movementId: null },
  ],
  split: null,
};

export function billDetail(overrides: Partial<IBillDetail> = {}): IBillDetail {
  return {
    card: card(),
    bill: OPEN_BILL,
    previousMonth: '2026-12',
    nextMonth: '2027-02',
    items: [
      {
        kind: 'MOVEMENT',
        purchaseKey: TV_PURCHASE.key,
        movement: movement({
          id: 'mov-tv-2',
          accountId: CARD.id,
          date: '2026-12-20',
          amountCents: -15000,
          description: 'LOJA DE TV',
          installment: { number: 2, total: 3 },
          purchase: { key: TV_PURCHASE.key, totalInstallments: 3, estimatedTotalCents: -45000 },
        }),
      },
      {
        kind: 'MOVEMENT',
        purchaseKey: null,
        movement: movement({
          id: 'mov-refund',
          accountId: CARD.id,
          date: '2026-12-22',
          time: '09:15',
          amountCents: 3000,
          description: 'ESTORNO MERCADO',
          annotation: annotation({ classification: 'REFUND' }),
        }),
      },
    ],
    purchases: [TV_PURCHASE],
    ...overrides,
  };
}

export function balance(overrides: Partial<IBalance> = {}): IBalance {
  return {
    openingCents: 0,
    dueCents: 0,
    upcomingCents: 0,
    paidCents: 0,
    overdueCents: 0,
    outstandingCents: 0,
    ...overrides,
  };
}

export function personMonth(overrides: Partial<IPersonMonth> = {}): IPersonMonth {
  return {
    month: toCivilDate().slice(0, 7),
    toChargeCents: 0,
    dueCents: 0,
    overdueCents: 0,
    creditCents: 0,
    nextDueDate: null,
    items: [],
    ...overrides,
  };
}

/** Uma linha da cobrança do mês. */
export function monthItem(overrides: Partial<IMonthItem> = {}): IMonthItem {
  return {
    kind: 'SHARE',
    description: 'PIZZARIA',
    dueDate: '2026-12-10',
    amountCents: 4_000,
    totalCents: 4_000,
    installment: null,
    overdue: false,
    projected: false,
    loan: null,
    ...overrides,
  };
}

export function person(overrides: Partial<IPerson> = {}): IPerson {
  return {
    id: 'p-ana',
    name: 'Ana',
    openingBalanceCents: 0,
    archived: false,
    balance: balance(),
    month: personMonth(),
    ...overrides,
  };
}

export const ANA = person();
export const BIA = person({ id: 'p-bia', name: 'Bia' });

/** O mês de hoje: as recorrências e o resumo são contados a partir dele. */
export const THIS_MONTH = toCivilDate().slice(0, 7);

export function occurrence(overrides: Partial<IOccurrence> = {}): IOccurrence {
  return {
    recurrenceId: 'rec-netflix',
    month: THIS_MONTH,
    expectedDate: `${THIS_MONTH}-20`,
    status: 'EXPECTED',
    late: false,
    amountCents: 5590,
    movementId: null,
    date: null,
    accountId: CARD.id,
    ...overrides,
  };
}

export function recurrence(overrides: Partial<IRecurrence> = {}): IRecurrence {
  return {
    id: 'rec-netflix',
    kind: 'EXPENSE',
    name: 'Netflix',
    amountCents: 5590,
    dayOfMonth: 20,
    accountId: CARD.id,
    contains: 'netflix',
    tolerancePercent: 15,
    categoryId: null,
    shares: null,
    startMonth: null,
    endMonth: null,
    createdAt: '2026-12-01T12:00:00.000Z',
    occurrences: [occurrence()],
    ...overrides,
  };
}

export const SALARY_RECURRENCE = recurrence({
  id: 'rec-salary',
  kind: 'INCOME',
  name: 'Salário',
  amountCents: 800000,
  dayOfMonth: 5,
  accountId: CHECKING.id,
  contains: 'salario',
  categoryId: SALARY.id,
  occurrences: [
    occurrence({
      recurrenceId: 'rec-salary',
      expectedDate: `${THIS_MONTH}-05`,
      status: 'SEEN',
      amountCents: 812345,
      movementId: 'mov-salary',
      date: `${THIS_MONTH}-05`,
      accountId: CHECKING.id,
    }),
  ],
});

/** O mês `back` meses antes de THIS_MONTH, como `AAAA-MM`. */
export function monthsBefore(back: number): string {
  const [year, month] = THIS_MONTH.split('-').map(Number) as [number, number];
  const index = year * 12 + month - 1 - back;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** O ritmo de um mês de 31 dias visto no dia 10: gastou 1.000 por dia, a média é 1.250. */
function pace(): IDashboard['pace'] {
  return {
    days: Array.from({ length: 31 }, (_, i) => ({
      day: i + 1,
      cents: i < 10 ? (i + 1) * 100_000 : null,
      averageCents: (i + 1) * 125_000,
    })),
    today: 10,
    spentCents: 1_000_000,
    averageToDateCents: 1_250_000,
    baseMonths: 3,
  };
}

export function monthSummary(overrides: Partial<IDashboard> = {}): IDashboard {
  return {
    previous: {
      month: monthsBefore(1),
      leftoverRealizedCents: 481105,
      myExpenseCents: 200000,
      categories: [{ categoryId: FOOD.id, cents: 100000 }],
    },
    // Seis meses, o último é o próprio mês.
    trend: [5, 4, 3, 2, 1, 0].map((back, i) => ({
      month: monthsBefore(back),
      incomeCents: 800000,
      myExpenseCents: 200000 + i * 10000,
      leftoverCents: 600000 - i * 10000,
      cashBalanceCents: 400000 - i * 10000,
    })),
    pace: pace(),
    wealth: {
      accountsCents: 1_500_000,
      investmentsCents: 300_000,
      cardsOwedCents: 201240,
      loansCents: 104000,
      peopleCents: 90000,
      netCents: 1_500_000 + 300_000 + 104000 + 90000 - 201240,
    },
    upcoming: {
      from: `${THIS_MONTH}-10`,
      to: `${THIS_MONTH}-16`,
      items: [
        {
          date: `${THIS_MONTH}-12`,
          kind: 'BILL',
          title: 'fatura UNICLASS BLACK',
          amountCents: -201240,
          ref: { cardId: CARD.id, month: THIS_MONTH },
        },
        {
          date: `${THIS_MONTH}-15`,
          kind: 'PERSON',
          title: 'Ana te paga',
          amountCents: 30000,
          ref: { personId: ANA.id },
        },
      ],
      inCents: 30000,
      outCents: 201240,
    },
    incomeSuggestions: [],
    nextMonth: {
      month: monthsBefore(-1),
      incomeCents: 500000,
      loansCents: 40000,
      bills: [
        {
          cardId: CARD.id,
          cardName: 'Cartão',
          dueDate: `${monthsBefore(-1)}-10`,
          totalCents: 300000,
          othersCents: 120000,
          myCents: 180000,
        },
      ],
      myBillsCents: 180000,
      otherExpensesCents: 20000,
      committedCents: 200000,
      freeCents: 340000,
    },
    avoidableCosts: {
      items: [],
      monthCents: 0,
      periodCents: 0,
      periodFrom: monthsBefore(11),
      axis: 'MOVEMENT_DATE',
    },
    insights: [
      {
        code: 'PACE_BELOW',
        tone: 'POSITIVE',
        text: 'você está gastando 20% menos que o normal para esta altura do mês',
      },
      {
        code: 'BILL_DUE_SOON',
        tone: 'ATTENTION',
        text: 'a fatura UNICLASS BLACK vence em 2 dias e falta R$ 2.012,40',
      },
    ],
    assistantInsights: [],
    ...monthBase(),
    ...overrides,
  };
}

function monthBase(): IMonthSummary {
  return {
    month: THIS_MONTH,
    startDate: null,
    beforeStart: false,
    income: {
      receivedCents: 812345,
      expectedCents: 0,
      unclassifiedCents: 0,
      unclassifiedCount: 0,
      axis: 'CASH_DATE',
    },
    myExpense: { totalCents: 300000, othersCents: 50000, myCents: 250000, axis: 'MOVEMENT_DATE' },
    cash: {
      inCents: 900000,
      outCents: 350000,
      balanceCents: 550000,
      ownTransfersCents: 0,
      axis: 'CASH_DATE',
    },
    bills: {
      dueCents: 201240,
      paidCents: 0,
      remainingCents: 201240,
      items: [
        {
          cardId: CARD.id,
          cardName: 'UNICLASS BLACK',
          dueDate: `${THIS_MONTH}-12`,
          state: 'CLOSED',
          totalCents: 201240,
          paidCents: null,
          expectedCount: 0,
        },
      ],
      axis: 'COMPETENCIA',
    },
    otherExpenses: { spentCents: 40000, expectedCents: 12000, axis: 'MOVEMENT_DATE' },
    people: { expectedCents: 30000, receivedCents: 10000, outstandingCents: 90000 },
    loans: { expectedCents: 0, receivedCents: 0, lentCents: 0 },
    leftover: { realizedCents: 581105, projectedCents: 589105 },
    categories: {
      items: [
        { categoryId: FOOD.id, name: FOOD.name, color: FOOD.color, cents: 150000 },
        { categoryId: null, name: 'sem categoria', color: null, cents: 100000 },
      ],
      totalCents: 250000,
      axis: 'MOVEMENT_DATE',
    },
    recurrences: [
      {
        recurrenceId: 'rec-salary',
        name: 'Salário',
        kind: 'INCOME',
        occurrence: SALARY_RECURRENCE.occurrences[0]!,
      },
      { recurrenceId: 'rec-netflix', name: 'Netflix', kind: 'EXPENSE', occurrence: occurrence() },
    ],
  };
}
