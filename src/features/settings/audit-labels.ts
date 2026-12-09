import { type AuditEventType } from './settings-api';

export const AUDIT_LABEL: Record<AuditEventType, string> = {
  ACCOUNT_CREATED: 'criou a conta',
  LOGIN_SUCCEEDED: 'entrou',
  LOGIN_FAILED: 'senha errada',
  DATA_EXPORTED: 'exportou os dados',
  ACCOUNT_DELETE_REJECTED: 'tentou excluir com senha errada',
  ACCOUNT_DELETED: 'excluiu tudo',
  TOKEN_CREATED: 'criou uma chave de assistente',
  TOKEN_REVOKED: 'revogou uma chave de assistente',
  MCP_ANNOTATION: 'um assistente anotou',
};

/** Os eventos que merecem atenção, em vermelho. */
export const SUSPICIOUS: ReadonlySet<AuditEventType> = new Set([
  'LOGIN_FAILED',
  'ACCOUNT_DELETE_REJECTED',
]);

const BROWSERS: readonly [RegExp, string][] = [
  [/Edg\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/Firefox\//, 'Firefox'],
  [/Chrome\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const SYSTEMS: readonly [RegExp, string][] = [
  [/Android/, 'Android'],
  [/iPhone|iPad/, 'iOS'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/Linux/, 'Linux'],
];

/** "Chrome no Linux" a partir do user agent; o texto cru quando não reconhece. */
export function describeUserAgent(userAgent: string | null): string {
  if (!userAgent) return 'navegador desconhecido';
  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1];
  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];
  if (browser && system) return `${browser} no ${system}`;
  return browser ?? system ?? userAgent;
}

const LOOPBACK = new Set(['::1', '127.0.0.1', '::ffff:127.0.0.1']);

/** De onde veio o acesso. O endereço da própria máquina vira "neste computador". */
export function describeIp(ip: string | null): string | null {
  if (!ip) return null;
  return LOOPBACK.has(ip) ? 'neste computador' : ip;
}
