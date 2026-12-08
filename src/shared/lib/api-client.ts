import { env } from '@shared/config/env';

/** O corpo de erro da dindin-api (`IErrorBody` no back). */
export interface IApiErrorBody {
  readonly code: string;
  readonly message: string;
  readonly details?: unknown;
  readonly correlationId?: string;
}

/**
 * Erro de API tipado. Carrega o `code` do backend para que a tela reaja a uma
 * regra específica sem depender do texto da mensagem.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
    public readonly correlationId?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/** A API não respondeu: fora do ar, sem rede ou bloqueada por CORS. */
export const NETWORK_ERROR_CODE = 'NETWORK_ERROR';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface IAuthHooks {
  readonly getAccessToken: () => string | null;
  /** Tenta renovar a sessão. Devolve o access token novo, ou `null` se não deu. */
  readonly refreshAccessToken: () => Promise<string | null>;
}

let authHooks: IAuthHooks = {
  getAccessToken: () => null,
  refreshAccessToken: () => Promise.resolve(null),
};

/**
 * Liga o cliente à sessão. Fica fora daqui para não criar ciclo: a sessão
 * usa o cliente para falar com `/auth/*`.
 */
export function configureApiAuth(hooks: IAuthHooks): void {
  authHooks = hooks;
}

/** As rotas de `/auth/*` cuidam do próprio 401: renovar a sessão nelas seria recursão. */
function isAuthPath(path: string): boolean {
  return path.startsWith('/auth/');
}
type SearchParams = Readonly<Record<string, string | number | boolean | undefined>>;

interface IRequestOptions {
  readonly body?: unknown;
  readonly searchParams?: SearchParams;
  readonly signal?: AbortSignal;
}

function buildUrl(path: string, searchParams?: SearchParams): string {
  const url = new URL(`${env.VITE_API_URL}${path}`);
  for (const [key, value] of Object.entries(searchParams ?? {})) {
    if (value !== undefined) url.searchParams.set(key, String(value));
  }
  return url.toString();
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: Partial<IApiErrorBody> = {};
  try {
    const parsed: unknown = await response.json();
    // `null` também é JSON válido: só um objeto pode trazer código e mensagem.
    if (parsed !== null && typeof parsed === 'object') {
      body = parsed;
    }
  } catch {
    // Resposta sem corpo JSON (ex.: um 502 do proxy): fica a mensagem padrão.
  }
  return new ApiError(
    response.status,
    body.code ?? 'UNKNOWN_ERROR',
    body.message ?? `Falha na requisição (${response.status})`,
    body.details,
    body.correlationId,
  );
}

async function send(
  method: Method,
  path: string,
  options: IRequestOptions,
  accessToken: string | null,
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['content-type'] = 'application/json';
  if (accessToken) headers.authorization = `Bearer ${accessToken}`;

  try {
    return await fetch(buildUrl(path, options.searchParams), {
      method,
      // O refresh token viaja num cookie httpOnly que só /auth/* recebe.
      credentials: 'include',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, NETWORK_ERROR_CODE, 'Não foi possível conectar ao Dindin');
  }
}

async function request<T>(method: Method, path: string, options: IRequestOptions = {}): Promise<T> {
  let response = await send(method, path, options, authHooks.getAccessToken());

  // Access token vencido: renova uma vez e repete. Se não renovar, o 401 segue
  // para quem chamou, e a sessão já terá virado anônima.
  if (response.status === 401 && !isAuthPath(path)) {
    const renewed = await authHooks.refreshAccessToken();
    if (renewed) {
      response = await send(method, path, options, renewed);
    }
  }

  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  get: <T>(path: string, options?: Omit<IRequestOptions, 'body'>) =>
    request<T>('GET', path, options),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, { body }),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, { body }),
  delete: <T>(path: string, body?: unknown) => request<T>('DELETE', path, { body }),
};
