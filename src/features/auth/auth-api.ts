import { api } from '@shared/lib/api-client';
import { type IAuthResponse } from './auth-types';

export function login(email: string, password: string): Promise<IAuthResponse> {
  return api.post<IAuthResponse>('/auth/login', { email, password });
}

export function refresh(): Promise<IAuthResponse> {
  return api.post<IAuthResponse>('/auth/refresh');
}

export function logout(): Promise<void> {
  return api.post<void>('/auth/logout');
}
