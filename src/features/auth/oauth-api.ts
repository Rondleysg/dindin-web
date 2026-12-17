import { api } from '@shared/lib/api-client';
import { type ApiTokenScope } from '@features/settings/settings-api';

/** Os parâmetros que o app manda na URL de `/autorizar`, repassados à API como vieram. */
const REQUEST_KEYS = [
  'response_type',
  'client_id',
  'redirect_uri',
  'code_challenge',
  'code_challenge_method',
  'state',
  'scope',
] as const;

export type IAuthorizationRequest = Partial<Record<(typeof REQUEST_KEYS)[number], string>>;

export function authorizationRequestOf(search: URLSearchParams): IAuthorizationRequest {
  const request: IAuthorizationRequest = {};
  for (const key of REQUEST_KEYS) {
    const value = search.get(key);
    if (value !== null) request[key] = value;
  }
  return request;
}

/** O que a tela mostra: quem pede, para onde o código volta e o que o app pediu. */
export interface IAuthorizationInfo {
  readonly clientName: string;
  readonly redirectHost: string;
  readonly scopes: readonly ApiTokenScope[];
}

export function describeAuthorization(request: IAuthorizationRequest): Promise<IAuthorizationInfo> {
  return api.get<IAuthorizationInfo>('/oauth/authorize', { searchParams: request });
}

/** A resposta do dono. A API devolve para onde voltar, com o código ou com a negação. */
export function decideAuthorization(
  request: IAuthorizationRequest,
  decision: { readonly approved: boolean; readonly scopes: readonly ApiTokenScope[] },
): Promise<{ readonly redirectTo: string }> {
  return api.post<{ redirectTo: string }>('/oauth/authorize', { ...request, ...decision });
}

/** Sai do Dindin de volta para o app. Separado para os testes trocarem. */
export const leaveTo = {
  go: (url: string): void => {
    window.location.assign(url);
  },
};
