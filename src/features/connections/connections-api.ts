import { api } from '@shared/lib/api-client';

export interface ICreditInfo {
  readonly brand: string | null;
  readonly limitCents: number | null;
  readonly availableCents: number | null;
  readonly closeDate: string | null;
  readonly dueDate: string | null;
}

export interface IAccount {
  readonly id: string;
  readonly type: 'BANK' | 'CREDIT';
  readonly subtype: string;
  readonly name: string;
  readonly numberLast4: string | null;
  /** Com o sinal de quem tem a conta: no cartão, a dívida é negativa. */
  readonly balanceCents: number;
  readonly currencyCode: string;
  readonly credit: ICreditInfo | null;
}

export type ConnectionAlertKind =
  'REAUTHORIZE' | 'CONSENT_EXPIRED' | 'CONSENT_EXPIRING' | 'OUTDATED' | 'STALE';

/** O que fazer por uma conexão. `danger`: nada novo chega; `warning`: ainda chega, mas vai parar. */
export interface IConnectionAlert {
  readonly kind: ConnectionAlertKind;
  readonly severity: 'danger' | 'warning';
  readonly message: string;
}

export interface IConnection {
  readonly id: string;
  readonly itemId: string;
  readonly institution: {
    readonly name: string;
    readonly imageUrl: string | null;
    readonly primaryColor: string | null;
  };
  readonly isOpenFinance: boolean;
  readonly isSandbox: boolean;
  readonly status: string;
  readonly consentExpiresAt: string | null;
  readonly providerUpdatedAt: string | null;
  readonly lastSyncAt: string | null;
  readonly lastSyncError: string | null;
  readonly isSyncing: boolean;
  /** Do mais grave ao mais leve; vazio quando está tudo em dia. */
  readonly alerts: readonly IConnectionAlert[];
  readonly accounts: readonly IAccount[];
}

export interface ISyncSummary {
  readonly accounts: number;
  readonly created: number;
  readonly updated: number;
  readonly restored: number;
  readonly deleted: number;
  /** O que o sync não leu e por quê (banco pedindo autorização, produto não atualizado). */
  readonly notice: string | null;
}

export async function listConnections(): Promise<readonly IConnection[]> {
  const { connections } = await api.get<{ connections: IConnection[] }>('/connections');
  return connections;
}

export async function createConnection(itemId: string): Promise<IConnection> {
  const { connection } = await api.post<{ connection: IConnection }>('/connections', { itemId });
  return connection;
}

export function syncConnection(
  id: string,
): Promise<{ connection: IConnection; summary: ISyncSummary }> {
  return api.post(`/connections/${encodeURIComponent(id)}/sync`);
}
