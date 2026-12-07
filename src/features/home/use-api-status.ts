import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@shared/lib/api-client';
import { getReadiness } from './health-api';

export type ApiStatus = 'checking' | 'ready' | 'database-down' | 'unreachable';

export const healthKeys = { readiness: ['health', 'readiness'] as const };

/**
 * O estado da API visto da tela. O `/ready` responde 503 com o banco fora, o
 * que chega aqui como `ApiError` de status 503 — não como API inacessível.
 */
export function useApiStatus(): ApiStatus {
  const query = useQuery({ queryKey: healthKeys.readiness, queryFn: getReadiness, retry: false });

  if (query.isPending) return 'checking';
  if (query.isSuccess) return 'ready';
  return query.error instanceof ApiError && query.error.status === 503
    ? 'database-down'
    : 'unreachable';
}
