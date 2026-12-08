import { type IBalance, type IPerson } from '@features/people/people-api';
import { type IConnection } from '@features/connections/connections-api';
import { type IMovement, type IMovementPage } from '@features/movements/movements-api';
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
    institution: 'Pluggy Bank',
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

export function person(overrides: Partial<IPerson> = {}): IPerson {
  return {
    id: 'p-ana',
    name: 'Ana',
    openingBalanceCents: 0,
    archived: false,
    balance: balance(),
    ...overrides,
  };
}

export const ANA = person();
export const BIA = person({ id: 'p-bia', name: 'Bia' });
