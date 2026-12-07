import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { server } from '@mocks/server';
import { installApiAuth } from '@features/auth/session';
import { resetSession } from '@features/auth/session-store';

installApiAuth();

// Requisição sem mock é erro: um teste nunca fala com a API de verdade.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
  // A sessão é estado de módulo: sem isto, um teste herdaria o login do anterior.
  resetSession();
});
afterAll(() => server.close());
