import { api } from '@shared/lib/api-client';
import { type IAuthResponse, type ISetupInput } from './auth-types';

export function login(email: string, password: string): Promise<IAuthResponse> {
  return api.post<IAuthResponse>('/auth/login', { email, password });
}

export function refresh(): Promise<IAuthResponse> {
  return api.post<IAuthResponse>('/auth/refresh');
}

export function logout(): Promise<void> {
  return api.post<void>('/auth/logout');
}

/** Se o Dindin ainda não tem conta: aí a tela de entrar vira a de criar conta. */
export async function getSetupStatus(): Promise<boolean> {
  return (await api.get<{ needsSetup: boolean }>('/auth/setup')).needsSetup;
}

export function setup(input: ISetupInput): Promise<IAuthResponse> {
  return api.post<IAuthResponse>('/auth/setup', input);
}
