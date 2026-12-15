import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { activeInvestment, closedInvestment, investmentOverview } from '@test/investment-fixtures';
import { routes } from '@app/routes';

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/investimentos' });
}

describe('InvestmentsPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/investments', investmentOverview());
  });

  it('mostra o total, o rendimento, a divisão e cada investimento com a taxa', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'investimentos' })).toBeInTheDocument();
    // O destaque: o total numa frase, a linha do saldo e quanto andou.
    const hero = await screen.findByRole('region', { name: 'investido agora' });
    expect(
      within(hero).getByRole('heading', { name: /^R\$\s15\.500,00 em 2 investimentos$/ }),
    ).toBeInTheDocument();
    expect(within(hero).getByRole('img', { name: 'o saldo de 01/12 a 08/12' })).toBeInTheDocument();
    expect(within(hero).getByText(/a mais que em 01\/12/)).toHaveTextContent(
      /^R\$\s500,00 a mais que em 01\/12$/,
    );

    const profit = screen.getByRole('region', { name: 'rendimento' });
    await waitFor(() => expect(profit).toHaveTextContent(/\+\s?R\$\s500,00/));
    expect(profit).toHaveTextContent('sobre R$ 10.000,00 aplicados, em parte dos investimentos');
    const yieldCard = screen.getByRole('region', { name: 'rendeu desde 01/12' });
    await waitFor(() => expect(yieldCard).toHaveTextContent(/\+\s?R\$\s42,00/));
    expect(within(yieldCard).getByText('em 2 investimentos')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'este mês' })).toHaveTextContent(
      'R$ 458,00 aplicados, R$ 0,00 resgatados',
    );

    // Onde está: por tipo, e por banco na outra aba.
    const where = screen.getByRole('region', { name: 'onde está' });
    expect(within(where).getByRole('heading', { name: '68% está em CDB' })).toBeInTheDocument();
    expect(within(where).getByRole('list', { name: 'por tipo' })).toHaveTextContent('Tesouro');
    await userEvent.setup().click(within(where).getByRole('tab', { name: 'por banco' }));
    expect(within(where).getByRole('tab', { name: 'por banco' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(within(where).getByRole('list', { name: 'por banco' })).toHaveTextContent('Banco Roxo');
    expect(
      within(where).getByRole('heading', { name: 'Banco Azul guarda 68%' }),
    ).toBeInTheDocument();

    const active = screen.getByRole('list', { name: 'investimentos ativos' });
    expect(
      within(active).getByText('110% do CDI · Banco Azul · vence em 01/06/2028'),
    ).toBeInTheDocument();
    expect(
      within(active).getByText('100% da Selic · Banco Roxo · vence em 01/03/2029'),
    ).toBeInTheDocument();
    expect(within(active).getByText('rendimento não informado')).toBeInTheDocument();

    const moves = screen.getByRole('list', { name: 'aplicações e resgates do mês' });
    expect(within(moves).getByText(/aplicação em Tesouro Selic 2029/)).toBeInTheDocument();
  });

  it('mostra os resgatados com o que voltou, o imposto e o lucro', async () => {
    mockGetRequest(
      '/investments',
      investmentOverview({
        closed: [
          closedInvestment(),
          closedInvestment({
            id: 'inv-older',
            name: 'CDB Antigo',
            investedCents: null,
            profitCents: null,
            receivedCents: 102_000,
            chargesCents: 0,
          }),
        ],
      }),
    );

    renderPage();

    const closed = await screen.findByRole('list', { name: 'investimentos resgatados' });
    expect(
      within(closed).getByText(
        'aplicou R$ 2.000,00, voltou R$ 2.015,00, com R$ 3,00 de imposto e IOF',
      ),
    ).toBeInTheDocument();
    expect(within(closed).getByText(/^\+ R\$\s15,00$/)).toBeInTheDocument();
    expect(within(closed).getAllByText(/resgatado em 01\/05\/2026 · 61 dias/)).toHaveLength(2);
    expect(
      within(closed).getByText(
        'voltou R$ 1.020,00; a aplicação é mais antiga que o histórico do banco',
      ),
    ).toBeInTheDocument();
  });

  it('sem investimento ativo e com uma foto só, explica o que falta', async () => {
    mockGetRequest(
      '/investments',
      investmentOverview({
        totalCents: 0,
        investedCents: 0,
        profitCents: 0,
        profitKnown: 'NONE',
        byType: [],
        byInstitution: [],
        active: [],
        evolution: [{ date: '2026-12-09', cents: 0 }],
        yieldSince: null,
        month: { month: '2026-12', appliedCents: 0, withdrawnCents: 0, chargesCents: 0, moves: [] },
      }),
    );

    renderPage();

    expect(await screen.findByText(/nenhum investimento ativo agora/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'onde está' })).not.toBeInTheDocument();
    const hero = screen.getByRole('region', { name: 'investido agora' });
    expect(within(hero).getByRole('heading', { name: 'nada aplicado agora' })).toBeInTheDocument();
    expect(
      within(hero).getByText(/a linha do saldo aparece a partir do segundo dia/),
    ).toBeInTheDocument();
    // Sem dado, uma etiqueta que diz por quê, nunca "—".
    expect(
      within(screen.getByRole('region', { name: 'rendimento' })).getByText(
        'sem investimento ativo',
      ),
    ).toBeInTheDocument();
    const yieldCard = screen.getByRole('region', { name: 'rendeu no período' });
    expect(within(yieldCard).getByText('ainda não dá para calcular')).toBeInTheDocument();
    expect(within(yieldCard).getByText('precisa de dois dias de fotos')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'aplicações e resgates do mês' })).getByRole(
        'heading',
        { name: 'nenhuma aplicação ou resgate' },
      ),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'este mês' })).getByText('sem movimento'),
    ).toBeInTheDocument();

    expect(screen.queryByText('—')).not.toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'investimentos resgatados' })).toBeInTheDocument();
  });

  it('mostra as caixinhas da conta, mesmo sem investimento ativo', async () => {
    mockGetRequest(
      '/investments',
      investmentOverview({
        totalCents: 200_009,
        yieldSince: null,
        byType: [{ key: 'RESERVE', cents: 200_009 }],
        byInstitution: [{ name: 'Banco Verde', cents: 200_009 }],
        active: [],
        reserves: [
          {
            id: 'r-viagem',
            name: 'Viagem',
            accountName: 'Conta',
            institution: 'Banco Verde',
            balanceCents: 200_004,
            rate: 120,
            rateType: 'CDI',
          },
          {
            id: 'r-sem-nome',
            name: null,
            accountName: 'Conta',
            institution: null,
            balanceCents: 5,
            rate: null,
            rateType: null,
          },
        ],
      }),
    );

    renderPage();

    const reserves = await screen.findByRole('list', { name: 'caixinhas' });
    expect(within(reserves).getByText('Viagem')).toBeInTheDocument();
    expect(within(reserves).getByText('120% do CDI · Banco Verde')).toBeInTheDocument();
    expect(within(reserves).getByText('R$ 2.000,04')).toBeInTheDocument();
    expect(within(reserves).getByText('caixinha sem nome')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'investido agora' })).getByRole('heading', {
        name: 'tudo em 2 caixinhas',
      }),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'onde está' })).getByRole('heading', {
        name: 'tudo em caixinha',
      }),
    ).toBeInTheDocument();
    // Só caixinhas: o "rendeu" não tem como ser calculado, e a tela diz por quê.
    expect(
      within(screen.getByRole('region', { name: 'rendeu no período' })).getByText(
        /as caixinhas não informam o que entra e sai/,
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'investimentos ativos' })).not.toBeInTheDocument();
    expect(screen.queryByText(/nenhum investimento ativo agora/)).not.toBeInTheDocument();
  });

  it('a evolução mostra o saldo e marca as aplicações do período', async () => {
    mockGetRequest(
      '/investments',
      investmentOverview({
        active: [
          activeInvestment({
            transactions: [
              {
                providerTransactionId: 't1',
                type: 'BUY',
                date: '2026-12-04',
                amountCents: 30_000,
                netAmountCents: null,
                chargesCents: 0,
              },
            ],
          }),
        ],
      }),
    );

    renderPage();

    const evolution = await screen.findByRole('region', { name: 'evolução' });
    expect(
      within(evolution).getByRole('heading', { name: /^R\$\s500,00 a mais que em 01\/12$/ }),
    ).toBeInTheDocument();
    expect(
      within(evolution).getByText('o saldo de cada dia; as bolinhas são aplicações e resgates'),
    ).toBeInTheDocument();
    const chart = within(evolution).getByRole('img', { name: 'o saldo de 01/12 a 08/12' });
    expect(chart.querySelectorAll('[data-mark="in"]')).toHaveLength(1);
  });

  it('avisa o investimento que vence nos próximos 30 dias', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-09T15:00:00Z') });
    mockGetRequest(
      '/investments',
      investmentOverview({ active: [activeInvestment({ dueDate: '2026-12-12' })] }),
    );

    renderPage();

    const active = await screen.findByRole('list', { name: 'investimentos ativos' });
    expect(within(active).getByText('vence em 3 dias').closest('[data-status]')).toHaveAttribute(
      'data-status',
      'attention',
    );
    expect(within(active).getByText(/^\+\s?R\$\s500,00$/)).toBeInTheDocument();
    expect(within(active).getByText('5%')).toBeInTheDocument();
    vi.useRealTimers();
  });

  it('está no menu', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: 'investimentos' })).toHaveAttribute(
      'href',
      '/investimentos',
    );
  });
});
