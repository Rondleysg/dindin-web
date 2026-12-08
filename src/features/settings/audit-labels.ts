import { type AuditEventType } from './settings-api';

export const AUDIT_LABEL: Record<AuditEventType, string> = {
  LOGIN_SUCCEEDED: 'entrou',
  LOGIN_FAILED: 'senha errada',
  DATA_EXPORTED: 'exportou os dados',
  ACCOUNT_DELETE_REJECTED: 'tentou excluir com senha errada',
  ACCOUNT_DELETED: 'excluiu tudo',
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
