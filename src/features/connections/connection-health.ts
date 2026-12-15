import { formatSince, plural } from '@shared/lib/format';
import { type Status } from '@shared/ui/status-badge';
import { type IConnection } from './connections-api';

/** Mais que isso sem ler é leitura atrasada. */
const STALE_HOURS = 24;

export interface IConnectionHealth {
  readonly status: Status;
  readonly text: string;
  /** "leu há 2 h", "ainda não leu". */
  readonly since: string;
}

const NEEDS_ACTION = new Set(['LOGIN_ERROR', 'OUTDATED', 'WAITING_USER_INPUT']);

export function isConsentExpired(connection: IConnection, now: Date = new Date()): boolean {
  return (
    connection.consentExpiresAt !== null &&
    new Date(connection.consentExpiresAt).getTime() <= now.getTime()
  );
}

/**
 * O estado de um banco numa palavra: "precisa de atenção" com login, erro de
 * leitura, aviso grave ou consentimento vencido; "lendo" enquanto lê;
 * "consentimento vence logo" e "leitura atrasada" como aviso; senão, "em dia".
 */
export function healthOf(connection: IConnection, now: Date = new Date()): IConnectionHealth {
  const since = connection.lastSyncAt
    ? `leu ${formatSince(connection.lastSyncAt, now)}`
    : 'ainda não leu';
  if (
    NEEDS_ACTION.has(connection.status) ||
    isConsentExpired(connection, now) ||
    connection.lastSyncError !== null ||
    connection.alerts.some((alert) => alert.severity === 'danger')
  ) {
    return { status: 'bad', text: 'precisa de atenção', since };
  }
  if (connection.isSyncing || connection.status === 'UPDATING') {
    return { status: 'attention', text: 'lendo', since };
  }
  if (connection.alerts.some((alert) => alert.kind === 'CONSENT_EXPIRING')) {
    return { status: 'attention', text: 'consentimento vence logo', since };
  }
  if (
    !connection.lastSyncAt ||
    now.getTime() - new Date(connection.lastSyncAt).getTime() > STALE_HOURS * 3_600_000
  ) {
    return { status: 'attention', text: 'leitura atrasada', since };
  }
  return { status: 'good', text: 'em dia', since };
}

/**
 * A frase do topo: "todos os bancos leram hoje", "todos em dia",
 * "1 banco precisa de atenção", "2 bancos com aviso" ou "nenhum banco conectado".
 */
export function healthConclusion(
  connections: readonly IConnection[],
  now: Date = new Date(),
): string {
  if (connections.length === 0) return 'nenhum banco conectado';
  const states = connections.map((connection) => healthOf(connection, now).status);
  const bad = states.filter((status) => status === 'bad').length;
  if (bad > 0)
    return `${plural(bad, 'banco', 'bancos')} ${bad === 1 ? 'precisa' : 'precisam'} de atenção`;
  const warned = states.filter((status) => status !== 'good').length;
  if (warned > 0) return `${plural(warned, 'banco', 'bancos')} com aviso`;
  return connections.length === 1 ? 'o banco está em dia' : 'todos os bancos estão em dia';
}
