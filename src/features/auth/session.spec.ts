import { mockGetRequest, mockNetworkError, mockPostRequest } from '@mocks/server';
import { AUTH_RESPONSE, SESSION_EXPIRED } from '@test/auth-fixtures';
import { api } from '@shared/lib/api-client';
import { refreshAccessToken, signIn, signOut } from './session';
import { getSession } from './session-store';

function fetchCallsTo(calls: ReadonlyArray<Parameters<typeof fetch>>, path: string): number {
  return calls.filter(([input]) => typeof input === 'string' && input.endsWith(path)).length;
}

describe('sessão', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('manda o access token nas requisições depois de entrar', async () => {
    mockPostRequest('/auth/login', AUTH_RESPONSE);
    mockGetRequest('/coisas', []);
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await signIn('dona@dindin.dev', 'uma-senha-bem-comprida');
    await api.get('/coisas');

    const [, init] = fetchSpy.mock.calls.at(-1) ?? [];
    expect((init?.headers as Record<string, string>).authorization).toBe('Bearer token-1');
  });

  it('com o access token vencido, renova uma vez e repete a requisição', async () => {
    mockPostRequest('/auth/login', { ...AUTH_RESPONSE, accessToken: 'vencido' });
    mockPostRequest('/auth/refresh', { ...AUTH_RESPONSE, accessToken: 'novo' });
    mockGetRequest('/coisas', ['ok']);
    mockGetRequest('/coisas', SESSION_EXPIRED, 401, { once: true });
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await signIn('dona@dindin.dev', 'uma-senha-bem-comprida');

    await expect(api.get('/coisas')).resolves.toEqual(['ok']);
    const [, retry] = fetchSpy.mock.calls.at(-1) ?? [];
    expect((retry?.headers as Record<string, string>).authorization).toBe('Bearer novo');
  });

  it('se a renovação falha, a sessão cai e o 401 segue para quem chamou', async () => {
    mockPostRequest('/auth/login', AUTH_RESPONSE);
    mockPostRequest('/auth/refresh', SESSION_EXPIRED, 401);
    mockGetRequest('/coisas', SESSION_EXPIRED, 401);

    await signIn('dona@dindin.dev', 'uma-senha-bem-comprida');

    await expect(api.get('/coisas')).rejects.toMatchObject({ status: 401 });
    expect(getSession().status).toBe('anonymous');
  });

  it('renovações simultâneas dividem uma única chamada', async () => {
    mockPostRequest('/auth/refresh', AUTH_RESPONSE);
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    const tokens = await Promise.all([refreshAccessToken(), refreshAccessToken()]);

    expect(tokens).toEqual(['token-1', 'token-1']);
    expect(fetchCallsTo(fetchSpy.mock.calls, '/auth/refresh')).toBe(1);
  });

  it('sair encerra a sessão mesmo com a API fora', async () => {
    mockPostRequest('/auth/login', AUTH_RESPONSE);
    mockNetworkError('post', '/auth/logout');

    await signIn('dona@dindin.dev', 'uma-senha-bem-comprida');
    await expect(signOut()).rejects.toMatchObject({ status: 0 });

    expect(getSession().status).toBe('anonymous');
  });
});
