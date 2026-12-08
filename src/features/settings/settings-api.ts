import { api } from '@shared/lib/api-client';

export type AuditEventType =
  | 'ACCOUNT_CREATED'
  | 'LOGIN_SUCCEEDED'
  | 'LOGIN_FAILED'
  | 'DATA_EXPORTED'
  | 'ACCOUNT_DELETE_REJECTED'
  | 'ACCOUNT_DELETED';

export interface IAuditEvent {
  readonly id: string;
  readonly type: AuditEventType;
  readonly at: string;
  readonly ip: string | null;
  readonly userAgent: string | null;
}

/** O que o usuário digita para confirmar a exclusão. Igual ao da API. */
export const DELETE_CONFIRMATION = 'EXCLUIR TUDO';

export async function listAuditEvents(): Promise<readonly IAuditEvent[]> {
  const { events } = await api.get<{ events: IAuditEvent[] }>('/audit');
  return events;
}

/** O JSON de tudo, como a API devolve. Só é repassado ao arquivo, nunca lido aqui. */
export interface IDataExport {
  readonly exportedAt: string;
  readonly [key: string]: unknown;
}

export function exportData(): Promise<IDataExport> {
  return api.get<IDataExport>('/export');
}

export function deleteAccount(password: string): Promise<unknown> {
  return api.delete('/account', { password, confirmation: DELETE_CONFIRMATION });
}
