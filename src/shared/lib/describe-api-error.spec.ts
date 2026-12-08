import { ApiError, NETWORK_ERROR_CODE } from './api-client';
import { describeApiError } from './describe-api-error';

describe('describeApiError', () => {
  it.each([
    [
      new ApiError(422, 'VALIDATION_ERROR', 'Dados inválidos', [{ field: 'x', message: 'Curto' }]),
      'Curto',
    ],
    [new ApiError(422, 'VALIDATION_ERROR', 'Dados inválidos', []), 'Dados inválidos'],
    [new ApiError(409, 'BUSINESS_RULE_VIOLATION', 'Já existe'), 'Já existe'],
    [new ApiError(500, 'INTERNAL_ERROR', 'boom'), 'padrão'],
    [
      new ApiError(0, NETWORK_ERROR_CODE, 'x'),
      'Não foi possível conectar ao Dindin. Tente de novo em instantes.',
    ],
    [new Error('x'), 'padrão'],
  ])('%#', (error, expected) => {
    expect(describeApiError(error, 'padrão')).toBe(expected);
  });
});
