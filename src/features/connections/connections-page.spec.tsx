import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockPostRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { ACCOUNTS, connection, WALLET } from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

const ITEM_ID = '2f1c0a8e-1234-4abc-8def-0123456789ab';
const DAY_MS = 86_400_000;

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/conexoes' });
}

async function connectItem(itemId: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText('Código da conexão'), itemId);
  await user.click(screen.getByRole('button', { name: 'conectar' }));
}

describe('ConnectionsPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/accounts', { accounts: ACCOUNTS });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mostra a conexão com as contas, os saldos e o cartão', async () => {
    mockGetRequest('/connections', { connections: [connection()] });

    renderPage();

    const card = await screen.findByRole('article', { name: 'Pluggy Bank' });
    expect(within(card).getByText('atualizada')).toBeInTheDocument();
    expect(within(card).getByText('teste')).toBeInTheDocument();
    expect(within(card).getByText('GOLD Conta Corrente')).toBeInTheDocument();
    expect(within(card).getByText('R$ 86.727,60')).toBeInTheDocument();
    expect(within(card).getByText('cartão •••• 9437 · vence 12/12')).toBeInTheDocument();
    expect(within(card).getByText('-R$ 2.012,40')).toBeInTheDocument();
    expect(within(card).getByText('disponível R$ 297.987,60')).toBeInTheDocument();
  });

  it('no topo, diz se os bancos estão em dia e quando cada um leu', async () => {
    const now = Date.now();
    mockGetRequest('/connections', {
      connections: [
        connection({ lastSyncAt: new Date(now - 2 * 3_600_000).toISOString() }),
        connection({
          id: 'conn-2',
          institution: { name: 'Outro Banco', imageUrl: null, primaryColor: null },
          status: 'LOGIN_ERROR',
          lastSyncAt: new Date(now - 3 * DAY_MS).toISOString(),
        }),
      ],
    });
    const user = userEvent.setup();

    renderPage();

    const overview = await screen.findByRole('region', { name: 'os bancos' });
    expect(
      within(overview).getByRole('heading', { name: '1 banco precisa de atenção' }),
    ).toBeInTheDocument();
    const rows = within(overview).getAllByRole('button');
    expect(rows[0]).toHaveTextContent('leu há 2 h');
    expect(within(rows[0]!).getByText('em dia').closest('[data-status]')).toHaveAttribute(
      'data-status',
      'good',
    );
    expect(rows[1]).toHaveTextContent('leu há 3 dias');
    expect(within(rows[1]!).getByText('precisa de atenção')).toBeInTheDocument();
    // O formulário fica recolhido no fim e abre no botão.
    expect(screen.queryByLabelText('Código da conexão')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'conectar outro banco' }));
    expect(screen.getByLabelText('Código da conexão')).toBeInTheDocument();
  });

  it('sem conexões, convida a conectar o primeiro banco', async () => {
    mockGetRequest('/connections', { connections: [] });

    renderPage();

    expect(await screen.findByText(/nenhum banco conectado ainda/)).toBeInTheDocument();
  });

  it('mostra até quando vale o consentimento', async () => {
    mockGetRequest('/connections', {
      connections: [connection({ consentExpiresAt: '2027-12-01T12:00:00.000Z' })],
    });

    renderPage();

    expect(await screen.findByText('consentimento até 01/12/2027')).toBeInTheDocument();
  });

  it('consentimento para vencer: a data em vermelho e o aviso da API com os dias', async () => {
    mockGetRequest('/connections', {
      connections: [
        connection({
          consentExpiresAt: '2099-12-20T12:00:00.000Z',
          alerts: [
            {
              kind: 'CONSENT_EXPIRING',
              severity: 'warning',
              message: 'O consentimento vence em 12 dias.',
            },
          ],
        }),
      ],
    });

    renderPage();

    expect(await screen.findByText('consentimento até 20/12/2099')).toHaveClass('text-bad');
    expect(screen.getByText('O consentimento vence em 12 dias.')).toBeInTheDocument();
  });

  it('avisa quando o consentimento venceu e a conexão pede reconexão', async () => {
    const yesterday = new Date(Date.now() - DAY_MS).toISOString();
    mockGetRequest('/connections', {
      connections: [connection({ consentExpiresAt: yesterday, status: 'LOGIN_ERROR' })],
    });

    renderPage();

    expect(await screen.findByText('consentimento vencido')).toBeInTheDocument();
    expect(screen.getByText('precisa reconectar')).toBeInTheDocument();
  });

  it('mostra os avisos da conexão, com o tom de cada um', async () => {
    mockGetRequest('/connections', {
      connections: [
        connection({
          alerts: [
            {
              kind: 'CONSENT_EXPIRING',
              severity: 'warning',
              message: 'O consentimento vence amanhã.',
            },
            { kind: 'STALE', severity: 'warning', message: 'Sem sincronizar há 3 dias.' },
          ],
        }),
      ],
    });

    renderPage();

    expect(await screen.findByText('O consentimento vence amanhã.')).toHaveAttribute(
      'role',
      'status',
    );
    expect(screen.getByText('Sem sincronizar há 3 dias.')).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('com reautorização pendente, mostra o aviso no lugar do erro repetido do sync', async () => {
    mockGetRequest('/connections', {
      connections: [
        connection({
          status: 'LOGIN_ERROR',
          lastSyncError: 'O banco pede uma nova autorização. Nada foi lido desta vez.',
          alerts: [
            {
              kind: 'REAUTHORIZE',
              severity: 'danger',
              message: 'O consentimento venceu. Renove a autorização no Meu Pluggy.',
            },
          ],
        }),
      ],
    });

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O consentimento venceu. Renove a autorização no Meu Pluggy.',
    );
    expect(screen.queryByText(/Nada foi lido desta vez/)).not.toBeInTheDocument();
  });

  it('mostra o erro do último sync', async () => {
    mockGetRequest('/connections', {
      connections: [connection({ lastSyncError: 'Não foi possível falar com a Pluggy' })],
    });

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível falar com a Pluggy',
    );
  });

  it('conecta um item e mostra a conexão nova', async () => {
    mockGetRequest('/connections', { connections: [] });
    mockPostRequest('/connections', { connection: connection({ itemId: ITEM_ID }) }, 201);
    const post = vi.spyOn(api, 'post');

    renderPage();
    await screen.findByText(/nenhum banco conectado ainda/);
    mockGetRequest('/connections', { connections: [connection({ itemId: ITEM_ID })] });
    await connectItem(`  ${ITEM_ID} `);

    expect(await screen.findByRole('article', { name: 'Pluggy Bank' })).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith('/connections', { itemId: ITEM_ID });
    // Com um banco, o formulário desce para o fim, recolhido.
    expect(screen.queryByLabelText('Código da conexão')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'conectar outro banco' })).toBeInTheDocument();
  });

  it('recusa um código mal copiado sem chamar a API', async () => {
    mockGetRequest('/connections', { connections: [] });
    const post = vi.spyOn(api, 'post');

    renderPage();
    await connectItem('nao-e-uuid');

    expect(await screen.findByText(/Esse código não parece certo/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalledWith('/connections', expect.anything());
  });

  it('mostra a mensagem da API quando o banco já está conectado', async () => {
    mockGetRequest('/connections', { connections: [] });
    mockPostRequest(
      '/connections',
      { code: 'BUSINESS_RULE_VIOLATION', message: 'Este banco já está conectado' },
      409,
    );

    renderPage();
    await connectItem(ITEM_ID);

    expect(await screen.findByRole('alert')).toHaveTextContent('Este banco já está conectado');
  });

  it('esconde detalhe de erro inesperado', async () => {
    mockGetRequest('/connections', { connections: [] });
    mockPostRequest('/connections', { code: 'INTERNAL_ERROR', message: 'stack trace' }, 500);

    renderPage();
    await connectItem(ITEM_ID);

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado ao conectar');
  });

  it('sincroniza e conta o que mudou', async () => {
    mockGetRequest('/connections', { connections: [connection()] });
    mockPostRequest('/connections/conn-1/sync', {
      connection: connection(),
      summary: { accounts: 2, created: 3, updated: 1, restored: 0, deleted: 0, notice: null },
    });
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'sincronizar' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Sincronizado: 3 novos, 1 atualizado.',
    );
  });

  it('um sync sem novidade diz que nada mudou', async () => {
    mockGetRequest('/connections', { connections: [connection()] });
    mockPostRequest('/connections/conn-1/sync', {
      connection: connection(),
      summary: { accounts: 2, created: 0, updated: 0, restored: 1, deleted: 2, notice: null },
    });
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'sincronizar' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Sincronizado: 1 restaurado, 2 removidos.',
    );
  });

  it('sync que não leu nada mostra o aviso, não "sincronizado"', async () => {
    const notice = 'O banco pede uma nova autorização. Renove o consentimento no Meu Pluggy.';
    mockGetRequest('/connections', { connections: [connection()] });
    mockPostRequest('/connections/conn-1/sync', {
      connection: connection({ status: 'LOGIN_ERROR', lastSyncError: notice }),
      summary: { accounts: 0, created: 0, updated: 0, restored: 0, deleted: 0, notice },
    });
    const user = userEvent.setup();

    renderPage();
    const button = await screen.findByRole('button', { name: 'sincronizar' });
    mockGetRequest('/connections', {
      connections: [connection({ status: 'LOGIN_ERROR', lastSyncError: notice })],
    });
    await user.click(button);

    expect(await screen.findByRole('alert')).toHaveTextContent(notice);
    expect(screen.queryByText(/Sincronizado/)).not.toBeInTheDocument();
  });

  it('mostra o motivo quando o sync é recusado', async () => {
    mockGetRequest('/connections', { connections: [connection()] });
    mockPostRequest(
      '/connections/conn-1/sync',
      { code: 'BUSINESS_RULE_VIOLATION', message: 'Já há uma sincronização em andamento' },
      409,
    );
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'sincronizar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Já há uma sincronização em andamento',
    );
  });

  describe('contas manuais', () => {
    beforeEach(() => mockGetRequest('/connections', { connections: [connection()] }));

    it('lista as contas manuais com o saldo', async () => {
      mockGetRequest('/accounts', { accounts: [...ACCOUNTS, WALLET] });

      renderPage();

      const section = await screen.findByRole('region', { name: 'contas manuais' });
      expect(await within(section).findByText('Carteira')).toBeInTheDocument();
      expect(within(section).getByText('· dinheiro')).toBeInTheDocument();
      expect(within(section).getByText('R$ 50,00')).toBeInTheDocument();
    });

    it('cria uma conta manual com saldo inicial', async () => {
      mockPostRequest('/accounts', { account: WALLET }, 201);
      const post = vi.spyOn(api, 'post');
      const user = userEvent.setup();

      renderPage();
      const form = await screen.findByRole('form', { name: 'Nova conta manual' });
      await user.type(within(form).getByLabelText('Nome'), 'Vale-refeição');
      await user.selectOptions(within(form).getByLabelText('Tipo'), 'benefício');
      await user.type(within(form).getByLabelText('Saldo inicial'), '350,00');
      await user.click(within(form).getByRole('button', { name: 'criar conta' }));

      expect(post).toHaveBeenCalledWith('/accounts', {
        name: 'Vale-refeição',
        subtype: 'BENEFIT',
        openingBalanceCents: 35000,
      });
    });

    it('recusa saldo inicial que não é valor', async () => {
      const post = vi.spyOn(api, 'post');
      const user = userEvent.setup();

      renderPage();
      const form = await screen.findByRole('form', { name: 'Nova conta manual' });
      await user.type(within(form).getByLabelText('Nome'), 'Carteira');
      await user.type(within(form).getByLabelText('Saldo inicial'), 'muito');
      await user.click(within(form).getByRole('button', { name: 'criar conta' }));

      expect(await within(form).findByText('Use um valor como 50,00')).toBeInTheDocument();
      expect(post.mock.calls.filter(([path]) => path === '/accounts')).toHaveLength(0);
    });
  });
});
