import { act, screen, within } from '@testing-library/react';
import { mockGetRequest, mockPostRequest } from '@mocks/server';
import userEvent from '@testing-library/user-event';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { ANA, CARD, monthSummary, monthsBefore, THIS_MONTH } from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';
import { paceMessage } from './pace-message';

/** Os detalhes do mês começam recolhidos: abre antes de procurar os painéis. */
async function openMonthDetails(): Promise<void> {
  await userEvent.click(await screen.findByRole('button', { name: 'ver detalhes do mês' }));
}

describe('início: os cards do mês', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/health/ready', { status: 'ok', checks: { database: 'up' } });
    mockGetRequest('/connections', { connections: [] });
    mockGetRequest('/dashboard', monthSummary());
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('com os valores ocultos, nenhum valor em reais aparece, nem nas frases, eixos e detalhes', async () => {
    const user = userEvent.setup();
    renderWithProviders(routes);
    await screen.findByRole('region', { name: 'sobra do mês' });
    expect(document.body).toHaveTextContent(/R\$\s?\d/);

    await user.click(screen.getByRole('button', { name: 'ocultar valores' }));

    expect(screen.getByRole('button', { name: 'mostrar valores' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(document.body).not.toHaveTextContent(/R\$\s?\d/);
    expect(document.body).toHaveTextContent('R$ ••••');
    // O fluxo e os detalhes abertos também escondem.
    expect(screen.getByRole('region', { name: 'para onde vai a receita' })).toHaveTextContent(
      'R$ ••••',
    );
    await user.click(screen.getByRole('button', { name: 'ver detalhes do mês' }));
    expect(document.body).not.toHaveTextContent(/R\$\s?\d/);
    // Os rótulos dos gráficos também escondem.
    const labels = [...document.querySelectorAll('[aria-label]')].map((el) =>
      el.getAttribute('aria-label'),
    );
    expect(labels.join(' ')).not.toMatch(/R\$\s?\d/);
  });

  it('mostra para onde vai a receita, com a frase do destino que mais leva', async () => {
    renderWithProviders(routes);

    const flow = await screen.findByRole('region', { name: 'para onde vai a receita' });
    expect(
      within(flow).getByRole('heading', { name: '70% do que entra vai para a sobra' }),
    ).toBeInTheDocument();
    expect(
      within(flow).getByRole('img', { name: 'o que entra no mês e para onde vai' }),
    ).toBeInTheDocument();
  });

  it('os detalhes do mês começam recolhidos e abrem ao clicar', async () => {
    const user = userEvent.setup();
    renderWithProviders(routes);

    const toggle = await screen.findByRole('button', { name: 'ver detalhes do mês' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('region', { name: 'receita' })).not.toBeInTheDocument();

    await user.click(toggle);

    expect(screen.getByRole('button', { name: 'esconder detalhes do mês' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    expect(screen.getByRole('region', { name: 'receita' })).toBeInTheDocument();
  });

  it('mostra as frases do mês, com o tom dito em palavra', async () => {
    renderWithProviders(routes);

    const strip = await screen.findByRole('region', { name: 'o que chama atenção' });
    const items = within(strip).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent(
      'boa notícia: você está gastando 20% menos que o normal para esta altura do mês',
    );
    expect(items[1]).toHaveTextContent('atenção: a fatura UNICLASS BLACK vence em 2 dias');
  });

  it('sem avisos do assistente, a fila não aparece', async () => {
    renderWithProviders(routes);

    await screen.findByRole('region', { name: 'o que chama atenção' });
    expect(screen.queryByRole('region', { name: 'avisos do assistente' })).not.toBeInTheDocument();
  });

  it('mostra a fila do assistente do mais recente ao mais antigo, com quem escreveu e quando', async () => {
    const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();
    mockGetRequest(
      '/dashboard',
      monthSummary({
        assistantInsights: [
          {
            id: 'b',
            tone: 'NEGATIVE',
            text: 'o iFood deste mês já passou o do mês passado inteiro',
            author: 'Claude',
            createdAt: hoursAgo(2),
            expiresOn: '2099-12-31',
          },
          {
            id: 'a',
            tone: 'POSITIVE',
            text: 'o mercado caiu R$ 80,00 desde a troca de loja',
            author: 'Claude',
            createdAt: hoursAgo(30),
            expiresOn: '2099-12-31',
          },
        ],
      }),
    );
    renderWithProviders(routes);

    const queue = await screen.findByRole('region', { name: 'avisos do assistente' });
    const items = within(queue).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent(
      'cuidado: o iFood deste mês já passou o do mês passado inteiro Claude · há 2 h',
    );
    expect(items[1]).toHaveTextContent(
      'boa notícia: o mercado caiu R$ 80,00 desde a troca de loja Claude · ontem',
    );
  });

  it('as entradas a classificar aparecem na sobra e na receita, com link para o extrato do mês', async () => {
    const base = monthSummary();
    mockGetRequest(
      '/dashboard',
      monthSummary({
        income: {
          ...base.income,
          receivedCents: 0,
          unclassifiedCents: 4_235_000,
          unclassifiedCount: 31,
        },
      }),
    );
    renderWithProviders(routes);
    await openMonthDetails();

    const leftover = await screen.findByRole('region', { name: 'sobra do mês' });
    expect(leftover).toHaveTextContent(/sem contar R\$\s42\.350,00 em entradas/);
    const [year, month] = base.month.split('-').map(Number) as [number, number];
    const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const href = `/extrato?classificacao=UNCLASSIFIED&de=${base.month}-01&ate=${base.month}-${lastDay}`;
    expect(within(leftover).getByRole('link', { name: 'classificar' })).toHaveAttribute(
      'href',
      href,
    );

    const income = screen.getByRole('region', { name: 'receita' });
    expect(within(income).getByRole('link', { name: '31 entradas a classificar' })).toHaveAttribute(
      'href',
      href,
    );
  });

  it('sem entradas a classificar, nada disso aparece', async () => {
    renderWithProviders(routes);

    const leftover = await screen.findByRole('region', { name: 'sobra do mês' });
    expect(leftover).not.toHaveTextContent('sem contar');
    expect(screen.queryByRole('link', { name: /a classificar/ })).not.toBeInTheDocument();
  });

  it('sem frase nenhuma, a faixa não aparece', async () => {
    mockGetRequest('/dashboard', monthSummary({ insights: [] }));
    const get = vi.spyOn(api, 'get');

    renderWithProviders(routes);
    await screen.findByRole('region', { name: 'patrimônio' });
    await act(async () => {
      await vi.waitFor(() => expect(get).toHaveBeenCalledWith('/dashboard', expect.anything()));
    });

    expect(screen.queryByRole('region', { name: 'o que chama atenção' })).not.toBeInTheDocument();
  });

  it('mostra o saldo do mês nas contas: o que entrou menos o que saiu', async () => {
    renderWithProviders(routes);

    const cash = await screen.findByRole('region', { name: 'saldo do mês' });
    expect(await within(cash).findByText(/^\+ R\$\s5\.500,00$/)).toBeInTheDocument();
    expect(within(cash).getByText('entrou').nextElementSibling).toHaveTextContent(
      /^R\$\s9\.000,00$/,
    );
    expect(within(cash).getByText('saiu').nextElementSibling).toHaveTextContent(/^R\$\s3\.500,00$/);
    expect(within(cash).queryByText(/caixinhas/)).not.toBeInTheDocument();
  });

  it('o que foi para caixinhas aparece à parte no saldo do mês', async () => {
    const base = monthSummary();
    mockGetRequest(
      '/dashboard',
      monthSummary({ cash: { ...base.cash, ownTransfersCents: -199_907 } }),
    );
    renderWithProviders(routes);

    const cash = await screen.findByRole('region', { name: 'saldo do mês' });
    expect(
      await within(cash).findByText(
        /R\$\s1\.999,07 foram para caixinhas ou contas suas fora do Dindin e não contam aqui/,
      ),
    ).toBeInTheDocument();
  });

  it('mostra o quanto do mês que vem já está comprometido, só com a minha parte das faturas', async () => {
    renderWithProviders(routes);

    const next = await screen.findByRole('region', { name: 'o mês que vem' });
    expect(
      await within(next).findByText(/^R\$\s3\.400,00 livres depois do já comprometido$/),
    ).toBeInTheDocument();
    expect(within(next).getByText('já comprometido').nextElementSibling).toHaveTextContent(
      /^R\$\s2\.000,00$/,
    );
    expect(within(next).getByText(/^37% de/)).toHaveTextContent(/R\$\s5\.400,00 que entram/);
    expect(within(next).getByText('parcelas de empréstimo').nextElementSibling).toHaveTextContent(
      /\+ R\$\s400,00/,
    );
    expect(within(next).getByText('sua parte das faturas').nextElementSibling).toHaveTextContent(
      /− R\$\s1\.800,00/,
    );
    expect(within(next).getByRole('link', { name: /^Cartão, vence/ })).toHaveAttribute(
      'href',
      `/cartoes/${CARD.id}/${monthsBefore(-1)}`,
    );
    expect(within(next).getByText(/das faturas, que são dos outros/)).toHaveTextContent(
      /^fora R\$\s1\.200,00 das faturas, que são dos outros\.$/,
    );
  });

  it('quando o comprometido passa do que entra, o mês que vem diz quanto falta', async () => {
    const base = monthSummary().nextMonth!;
    mockGetRequest(
      '/dashboard',
      monthSummary({ nextMonth: { ...base, committedCents: 600_000, freeCents: -60_000 } }),
    );
    renderWithProviders(routes);

    const next = await screen.findByRole('region', { name: 'o mês que vem' });
    expect(
      await within(next).findByText(/^faltam R\$\s600,00 para fechar o mês$/),
    ).toBeInTheDocument();
    expect(within(next).getByText('falta').nextElementSibling).toHaveTextContent(/R\$\s600,00/);
  });

  it('fora do mês corrente, o mês que vem não aparece', async () => {
    mockGetRequest('/dashboard', monthSummary({ nextMonth: null }));
    renderWithProviders(routes);

    await screen.findByRole('region', { name: 'sobra do mês' });
    expect(screen.queryByRole('region', { name: 'o mês que vem' })).not.toBeInTheDocument();
  });

  it('sem nada entrando nem saindo, o saldo do mês diz isso', async () => {
    mockGetRequest(
      '/dashboard',
      monthSummary({
        cash: { inCents: 0, outCents: 0, balanceCents: 0, ownTransfersCents: 0, axis: 'CASH_DATE' },
      }),
    );
    renderWithProviders(routes);

    const cash = await screen.findByRole('region', { name: 'saldo do mês' });
    expect(
      await within(cash).findByText('nada entrou nem saiu das contas neste mês.'),
    ).toBeInTheDocument();
    expect(within(cash).queryByText('entrou')).not.toBeInTheDocument();
  });

  it('na sobra, diz quanto ela seria se as entradas a classificar fossem receita', async () => {
    const base = monthSummary();
    mockGetRequest(
      '/dashboard',
      monthSummary({
        income: { ...base.income, unclassifiedCents: 1_000_000, unclassifiedCount: 3 },
        leftover: { realizedCents: -891_766, projectedCents: -891_766 },
      }),
    );
    renderWithProviders(routes);

    const leftover = await screen.findByRole('region', { name: 'sobra do mês' });
    expect(leftover).toHaveTextContent(/se todas forem receita:\s\+ R\$\s1\.082,34/);
    expect(leftover).toHaveTextContent('a receita menos as faturas e os gastos do mês');
  });

  describe('isto parece receita', () => {
    const SALARY = {
      name: 'Transferência recebida',
      accountId: 'acc-1',
      contains: 'TRANSFERENCIA RECEBIDA',
      amountCents: 243_582,
      dayOfMonth: 1,
      tolerancePercent: 15,
      months: 3,
    };
    beforeEach(() => {
      localStorage.clear();
      mockGetRequest('/dashboard', monthSummary({ incomeSuggestions: [SALARY] }));
    });

    it('"é receita" cria a receita recorrente com o que foi visto', async () => {
      const post = vi.spyOn(api, 'post');
      mockPostRequest('/recurrences', { recurrence: { id: 'rec-1' } }, 201);
      renderWithProviders(routes);

      const box = await screen.findByRole('region', { name: 'parece receita' });
      expect(box).toHaveTextContent(
        /Transferência recebida: cerca de R\$\s2\.435,82, por volta do dia 1, em 3 dos últimos 6 meses/,
      );
      await userEvent.click(within(box).getByRole('button', { name: 'é receita' }));

      await vi.waitFor(() =>
        expect(post).toHaveBeenCalledWith('/recurrences', {
          kind: 'INCOME',
          name: 'Transferência recebida',
          amountCents: 243_582,
          dayOfMonth: 1,
          accountId: 'acc-1',
          contains: 'TRANSFERENCIA RECEBIDA',
          tolerancePercent: 15,
          categoryId: null,
          shares: null,
          startMonth: null,
          endMonth: null,
        }),
      );
    });

    it('"não é" esconde a sugestão e lembra disso', async () => {
      const { unmount } = renderWithProviders(routes);

      const box = await screen.findByRole('region', { name: 'parece receita' });
      await userEvent.click(within(box).getByRole('button', { name: 'não é' }));

      expect(screen.queryByRole('region', { name: 'parece receita' })).not.toBeInTheDocument();
      unmount();
      renderWithProviders(routes);
      await screen.findByRole('region', { name: 'sobra do mês' });
      expect(screen.queryByRole('region', { name: 'parece receita' })).not.toBeInTheDocument();
    });
  });

  it('no celular, mostra duas frases e o resto ao pedir', async () => {
    renderWithProviders(routes);
    mockGetRequest(
      '/dashboard',
      monthSummary({
        insights: ['um', 'dois', 'três'].map((text) => ({
          code: 'X',
          tone: 'ATTENTION' as const,
          text,
        })),
      }),
    );

    const strip = await screen.findByRole('region', { name: 'o que chama atenção' });
    const third = await within(strip).findByText('três');
    expect(third.closest('li')).toHaveClass('hidden');
    await userEvent.click(within(strip).getByRole('button', { name: 'ver mais 1' }));
    expect(third.closest('li')).not.toHaveClass('hidden');
  });

  it('o gasto sem categoria leva ao extrato para categorizar', async () => {
    renderWithProviders(routes);

    const card = await screen.findByRole('region', { name: 'gasto por categoria' });
    expect(card).toHaveTextContent(/R\$\s1\.000,00 ainda sem categoria/);
    expect(within(card).getByRole('link', { name: 'categorizar' })).toHaveAttribute(
      'href',
      expect.stringMatching(/^\/extrato\?classificacao=EXPENSE&categoria=none&de=/),
    );
  });

  it('mostra o que dava para evitar no mês e nos últimos 12 meses', async () => {
    mockGetRequest(
      '/dashboard',
      monthSummary({
        avoidableCosts: {
          items: [
            { kind: 'IOF', name: 'IOF', monthCents: 1_500, monthCount: 2, periodCents: 4_000 },
            {
              kind: 'BANK_FEES',
              name: 'tarifas do banco',
              monthCents: 0,
              monthCount: 0,
              periodCents: 1_000,
            },
          ],
          monthCents: 1_500,
          periodCents: 5_000,
          periodFrom: '2026-01',
          axis: 'MOVEMENT_DATE',
        },
      }),
    );
    renderWithProviders(routes);
    await openMonthDetails();

    const panel = await screen.findByRole('region', { name: 'dava para evitar' });
    expect(panel).toHaveTextContent(/IOFR\$\s15,00/);
    expect(panel).toHaveTextContent(/no mêsR\$\s15,00/);
    expect(panel).toHaveTextContent(/nos últimos 12 mesesR\$\s50,00/);
  });

  it('sem nada a evitar, o painel não aparece', async () => {
    renderWithProviders(routes);
    await openMonthDetails();

    await screen.findByRole('region', { name: 'receita' });
    expect(screen.queryByRole('region', { name: 'dava para evitar' })).not.toBeInTheDocument();
  });

  it('sem pessoas, o painel de pessoas não aparece', async () => {
    const base = monthSummary();
    mockGetRequest(
      '/dashboard',
      monthSummary({
        people: { ...base.people, expectedCents: 0, receivedCents: 0, outstandingCents: 0 },
      }),
    );
    renderWithProviders(routes);
    await openMonthDetails();

    await screen.findByRole('region', { name: 'receita' });
    expect(screen.queryByRole('region', { name: 'pessoas' })).not.toBeInTheDocument();
  });

  it('mostra o patrimônio só com contas e investimentos, sem o que há a receber nem as faturas', async () => {
    renderWithProviders(routes);

    const wealth = await screen.findByRole('region', { name: 'patrimônio' });
    expect(await within(wealth).findByText(/^R\$\s18\.000,00$/)).toBeInTheDocument();
    expect(within(wealth).getByText(/^R\$\s15\.000,00$/)).toBeInTheDocument();
    expect(within(wealth).getByText('investimentos').closest('div')).toHaveTextContent(
      /R\$\s3\.000,00/,
    );
    expect(within(wealth).queryByText('empréstimos a receber')).not.toBeInTheDocument();
    expect(within(wealth).queryByText('pessoas a receber')).not.toBeInTheDocument();
    expect(within(wealth).queryByText('faturas em aberto')).not.toBeInTheDocument();
  });

  it('compara o ritmo de gasto com a média dos meses anteriores', async () => {
    renderWithProviders(routes);

    const pace = await screen.findByRole('region', { name: 'ritmo de gasto' });
    expect(
      within(pace).getByText('até o dia 10, você gastou 20% menos que a média.'),
    ).toBeInTheDocument();
    expect(
      within(pace).getByRole('img', { name: /contra a média de 3 meses/ }),
    ).toBeInTheDocument();
  });

  it('mostra a variação de cada categoria contra o mês anterior', async () => {
    renderWithProviders(routes);

    const categories = await screen.findByRole('region', { name: 'gasto por categoria' });
    const food = within(categories).getByText('Alimentação').closest('li')!;
    // Gasto que sobe é ruim: seta para cima, na cor de ruim.
    expect(within(food).getByText('50%').parentElement).toHaveAttribute('data-meaning', 'bad');
    expect(within(categories).getByText('total')).toBeInTheDocument();
  });

  it('lista os próximos 7 dias, cada item levando à sua tela', async () => {
    renderWithProviders(routes);

    const upcoming = await screen.findByRole('region', { name: 'próximos 7 dias' });
    expect(within(upcoming).getByRole('link', { name: /fatura UNICLASS BLACK/ })).toHaveAttribute(
      'href',
      `/cartoes/${CARD.id}/${THIS_MONTH}`,
    );
    expect(within(upcoming).getByRole('link', { name: /Ana te paga/ })).toHaveAttribute(
      'href',
      `/pessoas/${ANA.id}`,
    );
  });

  it('sem nada previsto, diz que a semana está livre', async () => {
    mockGetRequest(
      '/dashboard',
      monthSummary({
        upcoming: {
          from: `${THIS_MONTH}-10`,
          to: `${THIS_MONTH}-16`,
          items: [],
          inCents: 0,
          outCents: 0,
        },
      }),
    );
    renderWithProviders(routes);

    const upcoming = await screen.findByRole('region', { name: 'próximos 7 dias' });
    expect(
      within(upcoming).getByText('nada previsto para os próximos 7 dias.'),
    ).toBeInTheDocument();
  });

  it('mostra os últimos 6 meses, com a sobra e o saldo nas contas de cada um', async () => {
    renderWithProviders(routes);

    const trend = await screen.findByRole('region', { name: 'últimos 6 meses' });
    const months = within(trend).getAllByRole('listitem');
    expect(months).toHaveLength(6);
    expect(months[5]).toHaveAccessibleName(
      /receita R\$\s8\.000,00, meu gasto R\$\s2\.500,00, sobra \+ R\$\s5\.500,00, nas contas \+ R\$\s3\.500,00/,
    );
  });
});

describe('paceMessage', () => {
  const pace = monthSummary().pace;

  it('sem meses anteriores, não compara', () => {
    expect(paceMessage({ ...pace, baseMonths: 0 })).toBe(
      'ainda não há meses anteriores para comparar.',
    );
  });

  it('perto da média, diz que é o de costume', () => {
    expect(paceMessage({ ...pace, spentCents: 1_260_000 })).toBe(
      'até o dia 10, você está gastando como de costume.',
    );
  });

  it('num mês que já passou, fala do mês inteiro', () => {
    expect(paceMessage({ ...pace, today: null, spentCents: 1_500_000 })).toBe(
      'no mês inteiro, você gastou 20% mais que a média.',
    );
  });
});
