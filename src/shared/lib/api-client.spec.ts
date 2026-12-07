import {
  mockDeleteRequest,
  mockGetRequest,
  mockNetworkError,
  mockPatchRequest,
  mockPostRequest,
  mockPutRequest,
} from '@mocks/server';
import { api, ApiError, NETWORK_ERROR_CODE } from './api-client';

describe('api-client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('devolve o JSON de uma resposta 2xx', async () => {
    mockGetRequest('/coisas', { items: [1, 2] });

    await expect(api.get('/coisas')).resolves.toEqual({ items: [1, 2] });
  });

  it('aceita o corpo nos métodos de escrita', async () => {
    mockPostRequest('/coisas', { id: 'a' }, 201);
    mockPutRequest('/coisas/a', { id: 'a', v: 2 });
    mockPatchRequest('/coisas/a', { id: 'a', v: 3 });

    await expect(api.post('/coisas', { nome: 'x' })).resolves.toEqual({ id: 'a' });
    await expect(api.put('/coisas/a', { v: 2 })).resolves.toEqual({ id: 'a', v: 2 });
    await expect(api.patch('/coisas/a', { v: 3 })).resolves.toEqual({ id: 'a', v: 3 });
  });

  it('devolve undefined num 204', async () => {
    mockDeleteRequest('/coisas/a');

    await expect(api.delete('/coisas/a')).resolves.toBeUndefined();
  });

  it('monta a query string e ignora valores indefinidos', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    mockGetRequest('/coisas', []);

    await api.get('/coisas', { searchParams: { page: 2, q: undefined, ativo: true } });

    expect(spy).toHaveBeenCalledWith(
      expect.stringMatching(/\/coisas\?page=2&ativo=true$/),
      expect.anything(),
    );
  });

  it('transforma o corpo de erro da API em ApiError', async () => {
    mockGetRequest(
      '/coisas/x',
      { code: 'NOT_FOUND', message: 'Não existe', correlationId: 'c-1' },
      404,
    );

    const error = await api.get('/coisas/x').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
      message: 'Não existe',
      correlationId: 'c-1',
    });
  });

  it('usa uma mensagem padrão quando o erro não tem corpo JSON', async () => {
    mockGetRequest('/coisas', null, 502);

    await expect(api.get('/coisas')).rejects.toMatchObject({
      status: 502,
      code: 'UNKNOWN_ERROR',
      message: 'Falha na requisição (502)',
    });
  });

  it('marca falha de rede com status 0', async () => {
    mockNetworkError('get', '/coisas');

    await expect(api.get('/coisas')).rejects.toMatchObject({
      status: 0,
      code: NETWORK_ERROR_CODE,
    });
  });
});
