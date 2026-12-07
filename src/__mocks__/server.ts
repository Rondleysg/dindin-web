import { http, HttpResponse, type JsonBodyType } from 'msw';
import { setupServer } from 'msw/node';
import { env } from '@shared/config/env';

/**
 * O servidor msw dos testes e os helpers para registrar respostas.
 *
 * Testes nunca abrem handler próprio com `server.use` nem importam `msw`:
 * usam os helpers abaixo. Para outra resposta depois de uma ação, chame o
 * helper de novo antes dela — o último registro vence. Se faltar algo,
 * estenda este arquivo.
 */
export const server = setupServer();

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';

/** `path` é relativo à base da API, como nas chamadas do `api-client` (ex.: `/health/ready`). */
function toUrl(path: string): string {
  return `${env.VITE_API_URL}${path}`;
}

export interface IMockOptions {
  /**
   * Responde só à próxima chamada e depois sai da frente, devolvendo a vez ao
   * registro anterior. Serve para "primeiro 401, depois 200".
   */
  readonly once?: boolean;
}

function mockRequest(
  method: Method,
  path: string,
  body: JsonBodyType,
  status: number,
  options: IMockOptions,
): void {
  server.use(
    http[method](
      toUrl(path),
      () =>
        status === 204 ? new HttpResponse(null, { status }) : HttpResponse.json(body, { status }),
      { once: options.once ?? false },
    ),
  );
}

export function mockGetRequest(
  path: string,
  body: JsonBodyType = null,
  status = 200,
  options: IMockOptions = {},
): void {
  mockRequest('get', path, body, status, options);
}

export function mockPostRequest(
  path: string,
  body: JsonBodyType = null,
  status = 200,
  options: IMockOptions = {},
): void {
  mockRequest('post', path, body, status, options);
}

export function mockPutRequest(
  path: string,
  body: JsonBodyType = null,
  status = 200,
  options: IMockOptions = {},
): void {
  mockRequest('put', path, body, status, options);
}

export function mockPatchRequest(
  path: string,
  body: JsonBodyType = null,
  status = 200,
  options: IMockOptions = {},
): void {
  mockRequest('patch', path, body, status, options);
}

export function mockDeleteRequest(
  path: string,
  body: JsonBodyType = null,
  status = 204,
  options: IMockOptions = {},
): void {
  mockRequest('delete', path, body, status, options);
}

/** A API não responde: simula servidor fora do ar ou rede caída. */
export function mockNetworkError(method: Method, path: string): void {
  server.use(http[method](toUrl(path), () => HttpResponse.error()));
}
