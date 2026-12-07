import { ApiError } from '@shared/lib/api-client';
import { shouldRetry } from './query-client';

describe('shouldRetry', () => {
  it('não repete erro 4xx', () => {
    expect(shouldRetry(0, new ApiError(404, 'NOT_FOUND', 'x'))).toBe(false);
  });

  it('repete 5xx e falha de rede até duas vezes', () => {
    const serverError = new ApiError(503, 'X', 'x');
    expect(shouldRetry(0, serverError)).toBe(true);
    expect(shouldRetry(1, new ApiError(0, 'NETWORK_ERROR', 'x'))).toBe(true);
    expect(shouldRetry(2, serverError)).toBe(false);
  });
});
