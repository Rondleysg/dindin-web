import { api } from '@shared/lib/api-client';

export interface IReadiness {
  readonly status: 'ok' | 'unavailable';
  readonly checks: { readonly database: 'up' | 'down' };
}

export function getReadiness(): Promise<IReadiness> {
  return api.get<IReadiness>('/health/ready');
}
