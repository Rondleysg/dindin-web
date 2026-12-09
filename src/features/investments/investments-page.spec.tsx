import { screen, within } from '@testing-library/react';
import { mockGetRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { closedInvestment, investmentOverview } from '@test/investment-fixtures';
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
    expect(await screen.findByText('R$ 15.500,00')).toBeInTheDocument();
    expect(screen.getByText('2 investimentos ativos')).toBeInTheDocument();
    expect(screen.getByText(/^\+ R\$\s500,00$/)).toBeInTheDocument();
    expect(
      screen.getByText('sobre R$ 10.000,00 aplicados, em parte dos investimentos'),
    ).toBeInTheDocument();
    expect(screen.getByText('rendeu desde 01/12')).toBeInTheDocument();
    expect(screen.getByText(/^\+ R\$\s42,00$/)).toBeInTheDocument();

    const byType = screen.getByRole('region', { name: 'por tipo' });
    expect(within(byType).getByText('Tesouro')).toBeInTheDocument();
    const byBank = screen.getByRole('region', { name: 'por banco' });
    expect(within(byBank).getByText('Banco Roxo')).toBeInTheDocument();

    const active = screen.getByRole('list', { name: 'investimentos ativos' });
    expect(
      within(active).getByText('110% do CDI · Banco Azul · vence em 01/06/2028'),
    ).toBeInTheDocument();
    expect(
      within(active).getByText('100% da Selic · Banco Roxo · vence em 01/03/2029'),
    ).toBeInTheDocument();
    expect(within(active).getByText('rendimento não informado')).toBeInTheDocument();

    expect(
      screen.getByRole('img', { name: /saldo investido de 01\/12 a 08\/12/ }),
    ).toBeInTheDocument();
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
    expect(screen.queryByRole('region', { name: 'por tipo' })).not.toBeInTheDocument();
    expect(screen.getByText(/a evolução aparece a partir do segundo dia/)).toBeInTheDocument();
    expect(screen.getByText('nenhuma aplicação ou resgate este mês.')).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'investimentos resgatados' })).toBeInTheDocument();
  });

  it('mostra as caixinhas da conta, mesmo sem investimento ativo', async () => {
    mockGetRequest(
      '/investments',
      investmentOverview({
        totalCents: 200_009,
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
    expect(screen.getByText('2 caixinhas')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'por tipo' })).getByText('caixinha'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'investimentos ativos' })).not.toBeInTheDocument();
    expect(screen.queryByText(/nenhum investimento ativo agora/)).not.toBeInTheDocument();
  });

  it('está no menu', async () => {
    renderPage();

    expect(await screen.findByRole('link', { name: 'investimentos' })).toHaveAttribute(
      'href',
      '/investimentos',
    );
  });
});
