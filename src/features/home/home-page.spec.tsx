import { screen } from '@testing-library/react';
import { mockGetRequest, mockNetworkError } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { routes } from '@app/routes';

describe('HomePage', () => {
  beforeEach(mockSignedIn);

  it('cumprimenta pelo primeiro nome', async () => {
    mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });

    renderWithProviders(routes);

    expect(await screen.findByRole('heading', { name: 'oi, dona.' })).toBeInTheDocument();
  });

  it('mostra que API e banco estão no ar', async () => {
    mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });

    renderWithProviders(routes);

    expect(await screen.findByText('API e banco no ar')).toHaveAttribute('role', 'status');
  });

  it('distingue o banco fora (503) da API inacessível', async () => {
    mockGetRequest('/health/ready', { status: 'unavailable', checks: { database: 'down' } }, 503);

    renderWithProviders(routes);

    expect(await screen.findByText('API no ar, mas o banco está fora')).toBeInTheDocument();
  });

  it('avisa quando a API não responde', async () => {
    mockNetworkError('get', '/health/ready');

    renderWithProviders(routes);

    expect(await screen.findByText('Não foi possível falar com a API')).toBeInTheDocument();
  });

  it('mostra a página de não encontrado para rota desconhecida', async () => {
    renderWithProviders(routes, { initialEntry: '/nao-existe' });

    expect(
      await screen.findByRole('heading', { name: 'Página não encontrada' }),
    ).toBeInTheDocument();
  });
});
