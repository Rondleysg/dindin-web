import { mockGetRequest, mockPostRequest } from '@mocks/server';

export const OWNER = { id: 'u-1', name: 'Dona do Dindin', email: 'dona@dindin.dev' } as const;

export const AUTH_RESPONSE = { user: OWNER, accessToken: 'token-1', expiresInSeconds: 900 };

export const SESSION_EXPIRED = {
  code: 'UNAUTHORIZED',
  message: 'Sessão expirada. Entre de novo.',
};

/** O app abre com sessão: o refresh pelo cookie dá certo. A conta já existe. */
export function mockSignedIn(): void {
  mockPostRequest('/auth/refresh', AUTH_RESPONSE);
  mockGetRequest('/auth/setup', { needsSetup: false });
}

/** O app abre sem sessão: o refresh pelo cookie é recusado. A conta já existe. */
export function mockSignedOut(): void {
  mockPostRequest('/auth/refresh', SESSION_EXPIRED, 401);
  mockGetRequest('/auth/setup', { needsSetup: false });
}

/** Primeiro acesso: sem sessão e sem conta. */
export function mockFirstAccess(): void {
  mockPostRequest('/auth/refresh', SESSION_EXPIRED, 401);
  mockGetRequest('/auth/setup', { needsSetup: true });
}
