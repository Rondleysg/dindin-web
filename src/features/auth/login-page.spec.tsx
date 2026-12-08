import { act, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockNetworkError, mockPostRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import {
  AUTH_RESPONSE,
  OWNER,
  mockFirstAccess,
  mockSignedIn,
  mockSignedOut,
} from '@test/auth-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';
import { monthSummary } from '@test/open-finance-fixtures';

async function fillAndSubmit(email: string, password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('E-mail'), email);
  await user.type(screen.getByLabelText('Senha'), password);
  await user.click(screen.getByRole('button', { name: 'entrar' }));
}

describe('LoginPage', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  beforeEach(() => {
    mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });
    mockGetRequest('/dashboard', monthSummary());
    mockGetRequest('/connections', { connections: [] });
  });

  it('sem sessão, manda para o login', async () => {
    mockSignedOut();

    const { router } = renderWithProviders(routes);

    expect(await screen.findByRole('heading', { name: 'entrar' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/entrar');
  });

  it('entra e vai para o início', async () => {
    mockSignedOut();
    mockPostRequest('/auth/login', AUTH_RESPONSE);
    const post = vi.spyOn(api, 'post');

    renderWithProviders(routes);
    await fillAndSubmit(`  ${OWNER.email} `, 'uma-senha-bem-comprida');

    expect(await screen.findByRole('heading', { name: 'oi, dona.' })).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/auth/login', {
      email: OWNER.email,
      password: 'uma-senha-bem-comprida',
    });
  });

  it('depois de entrar, volta para a página que tinha pedido', async () => {
    mockSignedOut();
    mockPostRequest('/auth/login', AUTH_RESPONSE);

    const { router } = renderWithProviders(routes, { initialEntry: '/alguma-pagina?x=1' });
    await fillAndSubmit(OWNER.email, 'uma-senha-bem-comprida');

    await waitFor(() => expect(router.state.location.pathname).toBe('/alguma-pagina'));
    expect(router.state.location.search).toBe('?x=1');
  });

  it('mostra a mensagem do servidor quando a senha está errada', async () => {
    mockSignedOut();
    mockPostRequest(
      '/auth/login',
      { code: 'UNAUTHORIZED', message: 'E-mail ou senha incorretos' },
      401,
    );

    renderWithProviders(routes);
    await fillAndSubmit(OWNER.email, 'senha-errada');

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos');
    expect(screen.getByRole('heading', { name: 'entrar' })).toBeInTheDocument();
  });

  it('avisa quando o Dindin não responde', async () => {
    mockSignedOut();
    mockNetworkError('post', '/auth/login');

    renderWithProviders(routes);
    await fillAndSubmit(OWNER.email, 'qualquer-senha');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar ao Dindin',
    );
  });

  it('valida os campos sem chamar a API', async () => {
    mockSignedOut();
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderWithProviders(routes);
    await user.click(await screen.findByRole('button', { name: 'entrar' }));

    expect(await screen.findByText('Informe o e-mail')).toBeInTheDocument();
    expect(screen.getByText('Informe a senha')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalledWith('/auth/login', expect.anything());
  });

  it('com sessão, o login devolve para o início', async () => {
    mockSignedIn();

    const { router } = renderWithProviders(routes, { initialEntry: '/entrar' });

    expect(await screen.findByRole('heading', { name: 'oi, dona.' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/');
  });

  it('sair encerra a sessão e volta para o login', async () => {
    mockSignedIn();
    mockPostRequest('/auth/logout', null, 204);
    const user = userEvent.setup();

    renderWithProviders(routes);
    await user.click(await screen.findByRole('button', { name: 'sair' }));

    expect(await screen.findByRole('heading', { name: 'entrar' })).toBeInTheDocument();
    // Sem a sessão, o início não pode reaparecer depois que o logout responder.
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByRole('heading', { name: 'oi, dona.' })).not.toBeInTheDocument();
  });

  describe('primeiro acesso', () => {
    async function fillSetup(values: {
      name?: string;
      email?: string;
      password?: string;
      confirm?: string;
    }) {
      const user = userEvent.setup();
      const password = values.password ?? 'uma-senha-bem-comprida';
      await user.type(await screen.findByLabelText('Nome'), values.name ?? OWNER.name);
      await user.type(screen.getByLabelText('E-mail'), values.email ?? OWNER.email);
      await user.type(screen.getByLabelText('Senha (pelo menos 12 caracteres)'), password);
      await user.type(screen.getByLabelText('Repita a senha'), values.confirm ?? password);
      await user.click(screen.getByRole('button', { name: 'criar conta e entrar' }));
    }

    it('sem conta, a tela vira a de criar conta, que cria e já entra', async () => {
      mockFirstAccess();
      mockPostRequest('/auth/setup', AUTH_RESPONSE, 201);
      const post = vi.spyOn(api, 'post');

      const { router } = renderWithProviders(routes);
      expect(await screen.findByRole('heading', { name: 'criar sua conta' })).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: 'entrar' })).not.toBeInTheDocument();
      await fillSetup({});

      expect(await screen.findByRole('heading', { name: 'oi, dona.' })).toBeInTheDocument();
      expect(router.state.location.pathname).toBe('/');
      expect(post).toHaveBeenCalledWith('/auth/setup', {
        name: OWNER.name,
        email: OWNER.email,
        password: 'uma-senha-bem-comprida',
      });
    });

    it('confere a senha antes de chamar a API', async () => {
      mockFirstAccess();
      const post = vi.spyOn(api, 'post');

      renderWithProviders(routes);
      await fillSetup({ password: 'curta', confirm: 'outra' });

      expect(await screen.findByText('Use pelo menos 12 caracteres')).toBeInTheDocument();
      expect(screen.getByText('As senhas não são iguais')).toBeInTheDocument();
      expect(post).not.toHaveBeenCalledWith('/auth/setup', expect.anything());
    });

    it('mostra o que a API recusou', async () => {
      mockFirstAccess();
      mockPostRequest(
        '/auth/setup',
        {
          code: 'BUSINESS_RULE_VIOLATION',
          message: 'O Dindin já tem uma conta. Ele é de uma pessoa só.',
        },
        409,
      );

      renderWithProviders(routes);
      await fillSetup({});

      expect(await screen.findByRole('alert')).toHaveTextContent('O Dindin já tem uma conta.');
    });

    it('com o servidor fora, mostra o login, que avisa ao tentar entrar', async () => {
      mockSignedOut();
      mockNetworkError('get', '/auth/setup');
      mockNetworkError('post', '/auth/login');

      renderWithProviders(routes);
      await fillAndSubmit(OWNER.email, 'qualquer-senha');

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível conectar ao Dindin',
      );
    });
  });
});
