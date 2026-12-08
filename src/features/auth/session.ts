import { ApiError, configureApiAuth } from '@shared/lib/api-client';
import * as authApi from './auth-api';
import { type IAuthResponse, type ISetupInput } from './auth-types';
import { getSession, setSession } from './session-store';

function authenticate(response: IAuthResponse): void {
  setSession({ status: 'authenticated', user: response.user, accessToken: response.accessToken });
}

let inFlightRefresh: Promise<string | null> | null = null;

/**
 * Renova a sessão pelo cookie. Várias chamadas ao mesmo tempo (três queries
 * recebendo 401 juntas) dividem uma única ida ao servidor: o refresh token
 * vale uma vez, e um segundo refresh com ele derrubaria todas as sessões.
 */
export function refreshAccessToken(): Promise<string | null> {
  inFlightRefresh ??= authApi
    .refresh()
    .then((response) => {
      authenticate(response);
      return response.accessToken;
    })
    .catch((error: unknown) => {
      // Sem rede não é sessão inválida, mas também não há sessão para mostrar.
      if (error instanceof ApiError) setSession({ status: 'anonymous' });
      return null;
    })
    .finally(() => {
      inFlightRefresh = null;
    });
  return inFlightRefresh;
}

export async function restoreSession(): Promise<void> {
  const token = await refreshAccessToken();
  if (!token) setSession({ status: 'anonymous' });
}

export async function signIn(email: string, password: string): Promise<void> {
  authenticate(await authApi.login(email, password));
}

/** Cria a única conta no primeiro acesso e já entra com ela. */
export async function signUp(input: ISetupInput): Promise<void> {
  authenticate(await authApi.setup(input));
}

/** Sai mesmo se a API falhar: do lado do navegador, a sessão acaba de qualquer jeito. */
export async function signOut(): Promise<void> {
  try {
    await authApi.logout();
  } finally {
    setSession({ status: 'anonymous' });
  }
}

/** Liga o cliente de API à sessão. Chamado uma vez no boot (e no setup dos testes). */
export function installApiAuth(): void {
  configureApiAuth({
    getAccessToken: () => {
      const session = getSession();
      return session.status === 'authenticated' ? session.accessToken : null;
    },
    refreshAccessToken,
  });
}
