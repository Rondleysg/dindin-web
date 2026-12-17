import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockPostRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn, mockSignedOut } from '@test/auth-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';
import { leaveTo } from './oauth-api';

const REQUEST = {
  response_type: 'code',
  client_id: 'ddc_claude',
  redirect_uri: 'https://claude.ai/api/mcp/auth_callback',
  code_challenge: 'c'.repeat(43),
  code_challenge_method: 'S256',
  state: 'estado-1',
};
const ENTRY = `/autorizar?${new URLSearchParams(REQUEST).toString()}`;
const BACK = 'https://claude.ai/api/mcp/auth_callback?state=estado-1&code=abc';

describe('/autorizar', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/oauth/authorize', {
      clientName: 'Claude',
      redirectHost: 'claude.ai',
      scopes: ['read'],
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mostra quem pede e para onde vai, e autorizar com ler e anotar volta para o app', async () => {
    const get = vi.spyOn(api, 'get');
    const post = vi.spyOn(api, 'post');
    const go = vi.spyOn(leaveTo, 'go').mockImplementation(() => undefined);
    mockPostRequest('/oauth/authorize', { redirectTo: BACK });
    const user = userEvent.setup();
    renderWithProviders(routes, { initialEntry: ENTRY });

    expect(
      await screen.findByRole('heading', { name: 'conectar Claude ao dindin?' }),
    ).toBeInTheDocument();
    expect(get).toHaveBeenCalledWith('/oauth/authorize', { searchParams: REQUEST });
    expect(screen.getByText('claude.ai')).toBeInTheDocument();
    // O app pediu só ler: é o que vem marcado.
    expect(screen.getByLabelText(/só ler/)).toBeChecked();

    await user.click(screen.getByLabelText(/ler e anotar/));
    await user.click(screen.getByRole('button', { name: 'autorizar' }));

    expect(post).toHaveBeenCalledWith('/oauth/authorize', {
      ...REQUEST,
      approved: true,
      scopes: ['read', 'annotate'],
    });
    await vi.waitFor(() => expect(go).toHaveBeenCalledWith(BACK));
  });

  it('negar responde ao app sem dar acesso', async () => {
    const post = vi.spyOn(api, 'post');
    const go = vi.spyOn(leaveTo, 'go').mockImplementation(() => undefined);
    const denied = 'https://claude.ai/api/mcp/auth_callback?state=estado-1&error=access_denied';
    mockPostRequest('/oauth/authorize', { redirectTo: denied });
    const user = userEvent.setup();
    renderWithProviders(routes, { initialEntry: ENTRY });

    await user.click(await screen.findByRole('button', { name: 'negar' }));

    expect(post).toHaveBeenCalledWith('/oauth/authorize', {
      ...REQUEST,
      approved: false,
      scopes: ['read'],
    });
    await vi.waitFor(() => expect(go).toHaveBeenCalledWith(denied));
  });

  it('pedido inválido mostra o motivo e não oferece autorizar', async () => {
    mockGetRequest(
      '/oauth/authorize',
      {
        error: 'invalid_request',
        code: 'OAUTH_ERROR',
        message: 'redirect_uri não é o registrado pelo app',
      },
      400,
    );
    renderWithProviders(routes, { initialEntry: ENTRY });

    expect(
      await screen.findByRole('heading', { name: 'pedido de acesso inválido' }),
    ).toBeInTheDocument();
    expect(screen.getByText('redirect_uri não é o registrado pelo app')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'autorizar' })).not.toBeInTheDocument();
  });

  it('sem login, vai para entrar e guarda o pedido para voltar', async () => {
    mockSignedOut();
    const { router } = renderWithProviders(routes, { initialEntry: ENTRY });

    expect(await screen.findByRole('heading', { name: 'entrar' })).toBeInTheDocument();
    expect(router.state.location.state).toEqual({ from: ENTRY });
  });
});
