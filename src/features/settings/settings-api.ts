import { api } from '@shared/lib/api-client';

export type AuditEventType =
  | 'ACCOUNT_CREATED'
  | 'LOGIN_SUCCEEDED'
  | 'LOGIN_FAILED'
  | 'DATA_EXPORTED'
  | 'ACCOUNT_DELETE_REJECTED'
  | 'ACCOUNT_DELETED'
  | 'TOKEN_CREATED'
  | 'TOKEN_REVOKED'
  | 'MCP_ANNOTATION';

export interface IAuditEvent {
  readonly id: string;
  readonly type: AuditEventType;
  readonly at: string;
  readonly ip: string | null;
  readonly userAgent: string | null;
  /** O nome da chave, e no assistente também a ação. */
  readonly detail: string | null;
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

export type ApiTokenScope = 'read' | 'annotate';

/** Uma chave de assistente. O valor só aparece na criação. */
export interface IApiToken {
  readonly id: string;
  readonly name: string;
  /** O começo da chave, para reconhecer qual é. */
  readonly prefix: string;
  readonly scopes: readonly ApiTokenScope[];
  readonly createdAt: string;
  readonly lastUsedAt: string | null;
  readonly revokedAt: string | null;
}

export async function listApiTokens(): Promise<readonly IApiToken[]> {
  const { tokens } = await api.get<{ tokens: IApiToken[] }>('/tokens');
  return tokens;
}

export function createApiToken(input: {
  readonly name: string;
  readonly scopes: readonly ApiTokenScope[];
}): Promise<{ readonly token: string; readonly apiToken: IApiToken }> {
  return api.post('/tokens', input);
}

export function revokeApiToken(id: string): Promise<{ readonly apiToken: IApiToken }> {
  return api.delete(`/tokens/${id}`);
}
