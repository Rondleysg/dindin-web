import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockNetworkError } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { connection, monthSummary, THIS_MONTH } from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

/** Os detalhes do mês começam recolhidos: abre antes de procurar os painéis. */
async function openMonthDetails(): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name: 'ver detalhes do mês' }));
}

describe('HomePage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/dashboard', monthSummary());
    mockGetRequest('/connections', { connections: [] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cumprimenta pelo primeiro nome', async () => {
    mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });

    renderWithProviders(routes);

    expect(await screen.findByRole('heading', { name: 'oi, dona.' })).toBeInTheDocument();
  });

  it('com tudo funcionando, não mostra aviso nenhum', async () => {
    mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });
    const get = vi.spyOn(api, 'get');

    renderWithProviders(routes);
    await screen.findByRole('heading', { name: 'oi, dona.' });
    await act(async () => {
      await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/health/ready'));
    });

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('avisa, sem termo técnico, quando os dados não estão acessíveis (503)', async () => {
    mockGetRequest('/health/ready', { status: 'unavailable', checks: { database: 'down' } }, 503);

    renderWithProviders(routes);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O Dindin está com dificuldade para acessar os seus dados agora.',
    );
  });

  it('avisa quando o Dindin não responde', async () => {
    mockNetworkError('get', '/health/ready');

    renderWithProviders(routes);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar ao Dindin.',
    );
  });

  it('mostra a página de não encontrado para rota desconhecida', async () => {
    renderWithProviders(routes, { initialEntry: '/nao-existe' });

    expect(
      await screen.findByRole('heading', { name: 'essa página não existe' }),
    ).toBeInTheDocument();
  });

  describe('resumo do mês', () => {
    beforeEach(() => {
      mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });
    });

    it('mostra a sobra realizada e a projetada', async () => {
      renderWithProviders(routes);

      const leftover = await screen.findByRole('region', { name: 'sobra do mês' });
      // O número herói vem em partes (o R$ e os centavos menores); o texto continua inteiro.
      // E conta até o valor.
      await waitFor(() =>
        expect(within(leftover).getByText('já sobrou').nextElementSibling).toHaveTextContent(
          /^\+ R\$\s5\.811,05$/,
        ),
      );
      expect(within(leftover).getByText(/^\+ R\$\s5\.891,05$/)).toBeInTheDocument();
      expect(
        within(leftover).getByRole('heading', { name: /^sobram R\$\s5\.891,05 até o fim do mês$/ }),
      ).toBeInTheDocument();
    });

    it('diz em que data cada número foi contado', async () => {
      renderWithProviders(routes);
      await openMonthDetails();

      const income = await screen.findByRole('region', { name: 'receita' });
      expect(within(income).getByText('pela data em que o dinheiro entrou')).toBeInTheDocument();
      const bills = screen.getByRole('region', { name: 'faturas do mês' });
      expect(within(bills).getByText('pela fatura que vence no mês')).toBeInTheDocument();
      expect(within(bills).getByRole('link', { name: /UNICLASS BLACK/ })).toHaveAttribute(
        'href',
        `/cartoes/acc-card/${THIS_MONTH}`,
      );
      const expense = screen.getByRole('region', { name: 'meu gasto' });
      expect(within(expense).getByText('pela data do lançamento')).toBeInTheDocument();
      // O meu gasto é o total menos a parte dos outros.
      expect(within(expense).getByText(/^− R\$\s500,00$/)).toBeInTheDocument();
      expect(within(expense).getByText(/^R\$\s2\.500,00$/)).toBeInTheDocument();
      const people = screen.getByRole('region', { name: 'pessoas' });
      expect(within(people).getByText('falta receber, de todos os meses')).toBeInTheDocument();
    });

    it('lista o gasto por categoria e as recorrentes do mês', async () => {
      renderWithProviders(routes);
      await openMonthDetails();

      const categories = await screen.findByRole('region', { name: 'gasto por categoria' });
      expect(within(categories).getByText('Alimentação')).toBeInTheDocument();
      expect(within(categories).getByText('sem categoria')).toBeInTheDocument();
      const recurrences = screen.getByRole('region', { name: 'recorrentes do mês' });
      expect(within(recurrences).getByText(/^chegou em/)).toBeInTheDocument();
      expect(within(recurrences).getByText(/^prevista para/)).toBeInTheDocument();
      expect(within(recurrences).getByText(/^\+ R\$\s8\.123,45$/)).toBeInTheDocument();
      expect(within(recurrences).getByText(/^− R\$\s55,90$/)).toBeInTheDocument();
    });

    it('mostra os empréstimos do mês só quando há algum', async () => {
      renderWithProviders(routes);
      await screen.findByRole('region', { name: 'gasto por categoria' });
      expect(screen.queryByRole('region', { name: 'empréstimos' })).not.toBeInTheDocument();
    });

    it('mostra as parcelas de empréstimo do mês e o que falta', async () => {
      mockGetRequest(
        '/dashboard',
        monthSummary({ loans: { expectedCents: 26000, receivedCents: 13000, lentCents: 50000 } }),
      );
      renderWithProviders(routes);
      await openMonthDetails();

      const loans = await screen.findByRole('region', { name: 'empréstimos' });
      expect(within(loans).getByText('R$ 260,00')).toBeInTheDocument();
      expect(within(loans).getAllByText('R$ 130,00')).toHaveLength(2);
      expect(within(loans).getByText(/^− R\$\s500,00$/)).toBeInTheDocument();
    });

    it('troca de mês pelas setas', async () => {
      const get = vi.spyOn(api, 'get');
      const user = userEvent.setup();

      const { router } = renderWithProviders(routes);
      await screen.findByRole('region', { name: 'sobra do mês' });
      await user.click(screen.getByRole('button', { name: 'mês anterior' }));

      const [year, month] = THIS_MONTH.split('-').map(Number) as [number, number];
      const previous =
        month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, '0')}`;
      expect(get).toHaveBeenCalledWith('/dashboard', { searchParams: { month: previous } });
      expect(router.state.location.search).toBe(`?mes=${previous}`);
    });

    it('avisa que o mês é de antes da data de início', async () => {
      mockGetRequest(
        '/dashboard',
        monthSummary({ month: '2026-01', startDate: '2026-06-01', beforeStart: true }),
      );

      renderWithProviders(routes, { initialEntry: '/?mes=2026-01' });

      expect(await screen.findByText(/de antes da data de início/)).toBeInTheDocument();
    });

    it('num mês comum, não mostra o aviso de antes da data de início', async () => {
      renderWithProviders(routes);

      await screen.findByRole('region', { name: 'sobra do mês' });
      await act(async () => {
        await Promise.resolve();
      });
      expect(screen.queryByText(/de antes da data de início/)).not.toBeInTheDocument();
    });
  });

  describe('avisos das conexões', () => {
    beforeEach(() => {
      mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });
    });

    it('lista o que cada banco precisa e leva às conexões', async () => {
      mockGetRequest('/connections', {
        connections: [
          connection({
            id: 'c-1',
            institution: { name: 'Banco Azul', imageUrl: null, primaryColor: null },
            alerts: [
              {
                kind: 'CONSENT_EXPIRING',
                severity: 'warning',
                message:
                  'O consentimento vence em 12 dias. Renove a autorização no Meu Pluggy antes disso.',
              },
            ],
          }),
          connection({
            id: 'c-2',
            institution: { name: 'Banco Verde', imageUrl: null, primaryColor: null },
            alerts: [
              {
                kind: 'REAUTHORIZE',
                severity: 'danger',
                message: 'O consentimento venceu e nada novo chega deste banco.',
              },
            ],
          }),
        ],
      });

      renderWithProviders(routes);

      const banner = await screen.findByRole('region', { name: 'conexões precisam de você' });
      expect(within(banner).getByText(/vence em 12 dias/)).toBeInTheDocument();
      expect(within(banner).getByText('Banco Verde:')).toBeInTheDocument();
      expect(within(banner).getByRole('link', { name: 'ver conexões' })).toHaveAttribute(
        'href',
        '/conexoes',
      );
    });

    it('não mostra nada com tudo em dia', async () => {
      const get = vi.spyOn(api, 'get');
      mockGetRequest('/connections', { connections: [connection()] });

      renderWithProviders(routes);
      await screen.findByRole('heading', { name: 'oi, dona.' });
      await act(async () => {
        await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/connections'));
      });

      expect(screen.queryByRole('region', { name: /precisa/ })).not.toBeInTheDocument();
    });
  });
});
