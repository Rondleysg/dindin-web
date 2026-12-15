import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockPostRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { ANA } from '@test/open-finance-fixtures';
import { loan, portfolio } from '@test/loan-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/emprestimos' });
}

describe('LoansPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/loans/portfolio', { portfolio: portfolio() });
    mockGetRequest('/loans', { loans: [loan()] });
    mockGetRequest('/people', { people: [ANA] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mostra a carteira: o que está na rua, o lucro, o atraso e os empréstimos', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'empréstimos' })).toBeInTheDocument();
    // O destaque é o que falta voltar, com a frase e o anel do que já voltou.
    const remaining = await screen.findByRole('region', { name: 'a receber' });
    expect(
      within(remaining).getByRole('heading', { name: /^faltam R\$\s1\.040,00 para voltar$/ }),
    ).toBeInTheDocument();
    expect(
      within(remaining).getByRole('img', { name: '20% do combinado já voltou' }),
    ).toBeInTheDocument();
    expect(within(remaining).getByText(/de lucro nisso/)).toHaveTextContent(
      /^R\$\s240,00 de lucro nisso$/,
    );

    const street = screen.getByRole('region', { name: 'na rua' });
    expect(within(street).getByText('1 ativo')).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'taxa média' })).getByText('4,97% ao mês'),
    ).toBeInTheDocument();
    const overdue = screen.getByRole('region', { name: 'atrasado' });
    // O número conta até o valor.
    await waitFor(() => expect(overdue).toHaveTextContent(/R\$\s130,00/));
    expect(within(overdue).getByText('em 1 empréstimo')).toBeInTheDocument();

    const month = screen.getByRole('region', { name: 'este mês' });
    expect(
      within(month).getByRole('heading', { name: /^recebeu R\$\s0,00 de R\$\s130,00$/ }),
    ).toBeInTheDocument();
    expect(within(month).getByRole('meter', { name: 'recebido este mês' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(
      within(screen.getByRole('region', { name: 'esta semana' })).getByRole('heading', {
        name: 'nada previsto',
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'previsto e recebido por mês' })).toBeInTheDocument();

    const active = screen.getByRole('list', { name: 'empréstimos ativos' });
    const tile = within(active).getByRole('link', {
      name: 'Ana, R$ 1.000,00 em 10× mensais de R$ 130,00',
    });
    expect(tile).toHaveAttribute('href', '/emprestimos/loan-ana');
    expect(within(tile).getByText('em atraso').closest('[data-status]')).toHaveAttribute(
      'data-status',
      'bad',
    );
    expect(within(tile).getByText(/2 de 10 pagas/)).toBeInTheDocument();
    expect(within(tile).getByRole('meter', { name: 'parcelas pagas' })).toHaveAttribute(
      'aria-valuenow',
      '20',
    );
  });

  it('com mais de uma pessoa, mostra quem tem mais a devolver, com o atraso marcado', async () => {
    mockGetRequest('/loans/portfolio', {
      portfolio: portfolio({
        byPerson: [
          {
            personId: 'p-bia',
            personName: 'Bia',
            loansCount: 1,
            activeLoansCount: 1,
            lentCents: 50_000,
            receivedCents: 0,
            realizedProfitCents: 0,
            remainingCents: 20_000,
            overdueCents: 0,
            lossCents: 0,
          },
          {
            personId: ANA.id,
            personName: 'Ana',
            loansCount: 1,
            activeLoansCount: 1,
            lentCents: 100_000,
            receivedCents: 26_000,
            realizedProfitCents: 6_000,
            remainingCents: 104_000,
            overdueCents: 13_000,
            lossCents: 0,
          },
        ],
      }),
    });

    renderPage();

    const people = await screen.findByRole('region', { name: 'por pessoa' });
    expect(
      within(people).getByRole('heading', { name: /^Ana tem a maior parte: R\$\s1\.040,00$/ }),
    ).toBeInTheDocument();
    const rows = within(within(people).getByRole('list', { name: 'por pessoa' })).getAllByRole(
      'listitem',
    );
    expect(rows[0]).toHaveTextContent('Ana');
    expect(rows[0]).toHaveTextContent(/R\$\s130,00 atrasado/);
    expect(rows[1]).toHaveTextContent('Bia');
  });

  it('sem nada atrasado, diz isso em vez de mostrar zero', async () => {
    mockGetRequest('/loans/portfolio', {
      portfolio: portfolio({
        totals: { ...portfolio().totals, overdueCents: 0, overdueLoansCount: 0 },
      }),
    });

    renderPage();

    const overdue = await screen.findByRole('region', { name: 'atrasado' });
    expect(within(overdue).getByText('nada atrasado')).toBeInTheDocument();
    expect(overdue).not.toHaveTextContent('R$');
  });

  it('sem empréstimo, convida a cadastrar o primeiro', async () => {
    mockGetRequest('/loans/portfolio', {
      portfolio: portfolio({
        totals: { ...portfolio().totals, loansCount: 0 },
        monthly: [],
      }),
    });
    mockGetRequest('/loans', { loans: [] });

    renderPage();

    expect(await screen.findByText(/nenhum empréstimo ainda/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'na rua' })).not.toBeInTheDocument();
  });

  it('cadastra, mostrando a taxa calculada enquanto se digita', async () => {
    mockPostRequest('/loans/preview', { returns: loan().returns });
    mockPostRequest('/loans', { loan: loan() }, 201);
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'novo empréstimo' }));
    const form = screen.getByRole('form', { name: 'Novo empréstimo' });
    await user.selectOptions(await within(form).findByLabelText('Pessoa'), ANA.id);
    await user.type(within(form).getByLabelText('Valor emprestado'), '1.000,00');
    await user.type(within(form).getByLabelText('Valor da parcela'), '130,00');
    await user.type(within(form).getByLabelText('Número de parcelas'), '10');
    await user.clear(within(form).getByLabelText('Data do empréstimo'));
    await user.type(within(form).getByLabelText('Data do empréstimo'), '2026-08-05');
    await user.type(within(form).getByLabelText('Primeiro vencimento'), '2026-09-05');

    expect(
      await within(form).findByRole('status', { name: 'taxa do empréstimo' }, { timeout: 2000 }),
    ).toHaveTextContent('4,97% ao mês');
    expect(post).toHaveBeenCalledWith('/loans/preview', {
      principalCents: 100_000,
      installmentCents: 13_000,
      installmentsCount: 10,
      frequency: 'MONTHLY',
      lentOn: '2026-08-05',
      firstDueDate: '2026-09-05',
    });

    await user.type(within(form).getByLabelText('Como aparece no extrato (opcional)'), 'Ana Souza');
    await user.click(within(form).getByRole('button', { name: 'cadastrar' }));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/loans', {
        personId: ANA.id,
        principalCents: 100_000,
        installmentCents: 13_000,
        installmentsCount: 10,
        frequency: 'MONTHLY',
        lentOn: '2026-08-05',
        firstDueDate: '2026-09-05',
        contains: 'Ana Souza',
        note: null,
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('form', { name: 'Novo empréstimo' })).not.toBeInTheDocument(),
    );
  });

  it('não deixa cadastrar sem pessoa nem com o vencimento antes do empréstimo', async () => {
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'novo empréstimo' }));
    const form = screen.getByRole('form', { name: 'Novo empréstimo' });
    await user.type(within(form).getByLabelText('Valor emprestado'), '1.000,00');
    await user.type(within(form).getByLabelText('Valor da parcela'), '130,00');
    await user.type(within(form).getByLabelText('Número de parcelas'), '10');
    await user.clear(within(form).getByLabelText('Data do empréstimo'));
    await user.type(within(form).getByLabelText('Data do empréstimo'), '2026-08-05');
    await user.type(within(form).getByLabelText('Primeiro vencimento'), '2026-08-01');
    await user.click(within(form).getByRole('button', { name: 'cadastrar' }));

    expect(await within(form).findByText('Escolha a pessoa')).toBeInTheDocument();
    expect(
      within(form).getByText('O primeiro vencimento vem depois do empréstimo'),
    ).toBeInTheDocument();
    expect(post).not.toHaveBeenCalledWith('/loans', expect.anything());
  });

  it('mostra o motivo quando o contrato não fecha', async () => {
    mockPostRequest(
      '/loans/preview',
      {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos',
        details: [
          {
            field: 'installmentCents',
            message: 'O total das parcelas é menor que o valor emprestado',
          },
        ],
      },
      422,
    );
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'novo empréstimo' }));
    const form = screen.getByRole('form', { name: 'Novo empréstimo' });
    await user.type(within(form).getByLabelText('Valor emprestado'), '1.000,00');
    await user.type(within(form).getByLabelText('Valor da parcela'), '50,00');
    await user.type(within(form).getByLabelText('Número de parcelas'), '10');
    await user.type(within(form).getByLabelText('Primeiro vencimento'), '2099-01-01');

    expect(
      await within(form).findByText(/O total das parcelas é menor/, {}, { timeout: 2000 }),
    ).toBeInTheDocument();
  });
});
