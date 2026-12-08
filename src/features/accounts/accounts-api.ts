import { api } from '@shared/lib/api-client';
import { type IAccount } from '@features/connections/connections-api';

export type IManualAccountSubtype = 'CASH' | 'BENEFIT' | 'OTHER';

export interface IAccountListItem extends IAccount {
  readonly origin: 'PROVIDER' | 'MANUAL';
  /** O banco da conta; `null` na manual. */
  readonly institution: string | null;
}

export async function listAccounts(): Promise<readonly IAccountListItem[]> {
  const { accounts } = await api.get<{ accounts: IAccountListItem[] }>('/accounts');
  return accounts;
}

export async function createManualAccount(input: {
  readonly name: string;
  readonly subtype: IManualAccountSubtype;
  readonly openingBalanceCents: number;
}): Promise<IAccountListItem> {
  const { account } = await api.post<{ account: IAccountListItem }>('/accounts', input);
  return account;
}

/** "GOLD Conta Corrente •••• 2350". */
export function accountLabel(account: Pick<IAccount, 'name' | 'numberLast4'>): string {
  return account.numberLast4 ? `${account.name} •••• ${account.numberLast4}` : account.name;
}
