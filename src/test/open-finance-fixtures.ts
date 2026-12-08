import { type IConnection } from '@features/connections/connections-api';
import { type IMovement, type IMovementPage } from '@features/movements/movements-api';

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
    ...overrides,
  };
}

export function movementPage(
  items: readonly IMovement[],
  overrides: Partial<IMovementPage> = {},
): IMovementPage {
  return { items, page: 1, pageSize: 50, total: items.length, ...overrides };
}
