import { type ReactElement } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryRouter, RouterProvider, type RouteObject } from 'react-router';
import { render, type RenderResult } from '@testing-library/react';

interface IRenderOptions {
  readonly initialEntry?: string;
}

/** Um QueryClient novo por teste, sem retry: o erro aparece na primeira tentativa. */
function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
}

/** Monta as rotas num memory router, com o mesmo provider de dados do app. */
export function renderWithProviders(
  routes: RouteObject[],
  options: IRenderOptions = {},
): RenderResult & { router: ReturnType<typeof createMemoryRouter> } {
  const router = createMemoryRouter(routes, { initialEntries: [options.initialEntry ?? '/'] });
  const ui: ReactElement = (
    <QueryClientProvider client={createTestQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
  return { ...render(ui), router };
}
