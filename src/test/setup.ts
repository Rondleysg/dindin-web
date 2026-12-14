import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { MotionGlobalConfig } from 'motion/react';
import { server } from '@mocks/server';
import { installApiAuth } from '@features/auth/session';
import { resetSession } from '@features/auth/session-store';
import { resetHideValues } from '@shared/ui/hide-values';

installApiAuth();

// Nos testes, toda animação termina na hora: o número já aparece com o valor final.
MotionGlobalConfig.skipAnimations = true;
// A animação nativa do happy-dom é incompleta e quebra o motion: sem ela, o motion anima em JS.
Reflect.deleteProperty(Element.prototype, 'animate');

// Requisição sem mock é erro: um teste nunca fala com a API de verdade.
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  cleanup();
  // A sessão é estado de módulo: sem isto, um teste herdaria o login do anterior.
  resetSession();
  // O modo "ocultar valores" também: cada teste começa com os valores à mostra.
  localStorage.clear();
  resetHideValues();
});
afterAll(() => server.close());
