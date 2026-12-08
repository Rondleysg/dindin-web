import { useSyncExternalStore } from 'react';
import { type IUser } from './auth-types';

/**
 * - `unknown`: o app acabou de abrir e ainda não perguntou ao servidor;
 * - `anonymous`: ninguém entrou, ou a sessão caiu;
 * - `authenticated`: há usuário e access token.
 */
export type SessionState =
  | { readonly status: 'unknown' }
  | {
      readonly status: 'anonymous';
      /** Por que não há sessão, quando a tela de entrar precisa dizer. */
      readonly reason?: 'account-deleted';
    }
  | { readonly status: 'authenticated'; readonly user: IUser; readonly accessToken: string };

const UNKNOWN: SessionState = { status: 'unknown' };

/**
 * A sessão mora só na memória. O access token nunca vai para localStorage, onde
 * qualquer script injetado o leria. Recarregar a página recupera a sessão pelo
 * cookie httpOnly do refresh.
 */
let state: SessionState = UNKNOWN;
const listeners = new Set<() => void>();

export function getSession(): SessionState {
  return state;
}

export function setSession(next: SessionState): void {
  state = next;
  for (const listener of listeners) listener();
}

/** Volta ao estado de app recém-aberto. Usado entre testes. */
export function resetSession(): void {
  setSession(UNKNOWN);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useSession(): SessionState {
  return useSyncExternalStore(subscribe, getSession);
}
