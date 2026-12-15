import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockDeleteRequest, mockGetRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { monthSummary } from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';
import { type IAuditEvent } from './settings-api';
import { describeUserAgent } from './audit-labels';

const CHROME_LINUX =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

function event(overrides: Partial<IAuditEvent>): IAuditEvent {
  return {
    id: `e-${Math.random()}`,
    type: 'LOGIN_SUCCEEDED',
    at: '2026-12-08T13:00:00.000Z',
    ip: '127.0.0.1',
    userAgent: CHROME_LINUX,
    detail: null,
    ...overrides,
  };
}

const EXPORT = {
  format: 'dindin-export',
  version: 1,
  exportedAt: '2026-12-08T13:00:00.000Z',
  data: {},
};

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/configuracoes' });
}

describe('SettingsPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/audit', { events: [] });
    mockGetRequest('/tokens', { tokens: [] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('acessos recentes', () => {
    it('lista os acessos, com navegador e IP, e destaca a senha errada', async () => {
      mockGetRequest('/audit', {
        events: [
          event({ type: 'LOGIN_FAILED', ip: '10.0.0.9' }),
          event({ type: 'DATA_EXPORTED' }),
          event({ type: 'LOGIN_SUCCEEDED', userAgent: null, ip: null }),
          event({ type: 'LOGIN_SUCCEEDED', ip: '::1' }),
        ],
      });

      renderPage();

      const list = await screen.findByRole('list', { name: 'Acessos' });
      const items = within(list).getAllByRole('listitem');
      expect(items).toHaveLength(4);
      expect(items[0]).toHaveTextContent('senha errada');
      expect(items[0]).toHaveTextContent('Chrome no Linux · 10.0.0.9');
      expect(within(items[0] as HTMLElement).getByText('senha errada')).toHaveClass('text-bad');
      expect(
        screen.getByRole('heading', { name: /^\d+ tentativas? estranhas?$/ }),
      ).toBeInTheDocument();
      expect(items[1]).toHaveTextContent('exportou os dados');
      expect(items[2]).toHaveTextContent('navegador desconhecido');
      expect(items[3]).toHaveTextContent('Chrome no Linux · neste computador');
    });

    it('diz quando ainda não há registro', async () => {
      renderPage();
      expect(await screen.findByText('nenhum registro ainda.')).toBeInTheDocument();
    });
  });

  describe('exportar', () => {
    it('baixa os dados com a data no nome e relê os acessos', async () => {
      const createObjectURL = vi.fn(() => 'blob:dindin');
      const revokeObjectURL = vi.fn();
      Object.assign(URL, { createObjectURL, revokeObjectURL });
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
      const get = vi.spyOn(api, 'get');
      mockGetRequest('/export', EXPORT);

      renderPage();
      await screen.findByText('nenhum registro ainda.');
      mockGetRequest('/audit', { events: [event({ type: 'DATA_EXPORTED' })] });
      await userEvent.click(screen.getByRole('button', { name: 'baixar meus dados' }));

      expect(await screen.findByText('Arquivo baixado.')).toBeInTheDocument();
      expect(click).toHaveBeenCalledTimes(1);
      const link = click.mock.contexts[0] as HTMLAnchorElement;
      expect(link.download).toBe('dindin-2026-12-08.json');
      expect(createObjectURL).toHaveBeenCalledWith(expect.any(Blob));
      expect(await screen.findByText('exportou os dados')).toBeInTheDocument();
      expect(get).toHaveBeenCalledWith('/export');
    });

    it('mostra o erro da exportação', async () => {
      mockGetRequest('/export', { code: 'INTERNAL_ERROR', message: 'x' }, 500);

      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'baixar meus dados' }));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Não foi possível exportar. Tente de novo.',
      );
    });
  });

  describe('excluir tudo', () => {
    async function fill(password: string, confirmation: string): Promise<HTMLElement> {
      renderPage();
      const form = await screen.findByRole('form', { name: 'Excluir tudo' });
      if (password) await userEvent.type(within(form).getByLabelText('Sua senha'), password);
      if (confirmation) {
        await userEvent.type(
          within(form).getByLabelText('Digite EXCLUIR TUDO para confirmar'),
          confirmation,
        );
      }
      return form;
    }

    it('só libera o botão com a senha e a frase exata', async () => {
      const form = await fill('minha-senha', 'excluir tudo');
      const button = within(form).getByRole('button', { name: 'excluir tudo para sempre' });
      expect(button).toBeDisabled();

      await userEvent.clear(within(form).getByLabelText('Digite EXCLUIR TUDO para confirmar'));
      await userEvent.type(
        within(form).getByLabelText('Digite EXCLUIR TUDO para confirmar'),
        'EXCLUIR TUDO',
      );
      expect(button).toBeEnabled();
    });

    it('senha errada: mostra o erro e continua aqui', async () => {
      mockDeleteRequest(
        '/account',
        {
          code: 'VALIDATION_ERROR',
          message: 'Senha incorreta',
          details: [{ field: 'password', message: 'Senha incorreta' }],
        },
        422,
      );
      const form = await fill('errada', 'EXCLUIR TUDO');

      await userEvent.click(within(form).getByRole('button', { name: 'excluir tudo para sempre' }));

      expect(await within(form).findByRole('alert')).toHaveTextContent('Senha incorreta');
      expect(screen.getByRole('heading', { name: 'configurações' })).toBeInTheDocument();
    });

    it('Pluggy fora: mostra que nada foi apagado', async () => {
      const message =
        'Não foi possível apagar as conexões na Pluggy. Nada foi apagado aqui; tente de novo.';
      mockDeleteRequest('/account', { code: 'PROVIDER_UNAVAILABLE', message }, 502);
      const form = await fill('minha-senha', 'EXCLUIR TUDO');

      await userEvent.click(within(form).getByRole('button', { name: 'excluir tudo para sempre' }));

      expect(await within(form).findByRole('alert')).toHaveTextContent(message);
    });

    it('apaga, encerra a sessão e abre a criação de conta dizendo o que houve', async () => {
      mockDeleteRequest('/account', { providerItemsDeleted: 1, documentsDeleted: {} }, 200);
      // Depois de apagar, o Dindin não tem mais conta.
      mockGetRequest('/auth/setup', { needsSetup: true });
      const remove = vi.spyOn(api, 'delete');
      const form = await fill('minha-senha', 'EXCLUIR TUDO');

      await userEvent.click(within(form).getByRole('button', { name: 'excluir tudo para sempre' }));

      expect(
        await screen.findByText(/tudo foi apagado: os seus dados e as conexões com os bancos/),
      ).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'criar sua conta' })).toBeInTheDocument();
      expect(remove).toHaveBeenCalledWith('/account', {
        password: 'minha-senha',
        confirmation: 'EXCLUIR TUDO',
      });
    });
  });

  it('está no menu', async () => {
    mockGetRequest('/connections', { connections: [] });
    mockGetRequest('/dashboard', monthSummary());
    mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });
    renderWithProviders(routes);

    const nav = await screen.findByRole('navigation', { name: 'Principal' });
    await act(async () => {
      await userEvent.click(within(nav).getByRole('link', { name: 'configurações' }));
    });

    expect(await screen.findByRole('heading', { name: 'configurações' })).toBeInTheDocument();
  });
});

describe('describeUserAgent', () => {
  it.each([
    [CHROME_LINUX, 'Chrome no Linux'],
    ['Mozilla/5.0 (Windows NT 10.0) Gecko/20100101 Firefox/133.0', 'Firefox no Windows'],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605 Version/18.0 Mobile Safari/604.1',
      'Safari no iOS',
    ],
    ['Mozilla/5.0 (Windows NT 10.0) Chrome/131.0 Safari/537.36 Edg/131.0', 'Edge no Windows'],
    ['curl/8.5.0', 'curl/8.5.0'],
    [null, 'navegador desconhecido'],
  ])('%s → %s', (userAgent, expected) => {
    expect(describeUserAgent(userAgent)).toBe(expected);
  });
});
