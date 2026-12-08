import { ApiError, NETWORK_ERROR_CODE } from './api-client';

/**
 * A frase para a tela a partir de um erro da API. Num 422, vale o primeiro
 * detalhe ("Use pelo menos 3 letras"); em outro 4xx, a mensagem da API; no
 * resto, `fallback`.
 */
export function describeApiError(error: unknown, fallback: string): string {
  if (!(error instanceof ApiError)) return fallback;
  if (error.code === NETWORK_ERROR_CODE)
    return 'Não foi possível conectar ao Dindin. Tente de novo em instantes.';
  if (error.status === 422 && Array.isArray(error.details)) {
    const first: unknown = error.details[0];
    if (first && typeof first === 'object' && 'message' in first) {
      if (typeof first.message === 'string') return first.message;
    }
  }
  return error.status < 500 ? error.message : fallback;
}
