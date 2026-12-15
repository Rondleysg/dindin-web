import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  mockDeleteRequest,
  mockGetRequest,
  mockPatchRequest,
  mockPostRequest,
} from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import {
  ACCOUNTS,
  ANA,
  CARD,
  CATEGORIES,
  CHECKING,
  FOOD,
  SALARY,
  SALARY_RECURRENCE,
  THIS_MONTH,
  monthsBefore,
  occurrence,
  recurrence,
} from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

const NETFLIX = recurrence({
  shares: [
    { personId: ANA.id, amountCents: 2795 },
    { personId: null, amountCents: 2795 },
  ],
});
const SPOTIFY = recurrence({
  id: 'rec-spotify',
  name: 'Spotify',
  amountCents: 2190,
  dayOfMonth: 3,
  contains: 'spotify',
  occurrences: [
    occurrence({
      recurrenceId: 'rec-spotify',
      expectedDate: `${THIS_MONTH}-03`,
      status: 'EXPECTED',
      late: true,
      amountCents: 2190,
    }),
  ],
});

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/recorrentes' });
}

describe('RecurrencesPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/recurrences', { recurrences: [NETFLIX, SPOTIFY, SALARY_RECURRENCE] });
    mockGetRequest('/accounts', { accounts: ACCOUNTS });
    mockGetRequest('/categories', { categories: CATEGORIES });
    mockGetRequest('/people', { people: [ANA] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lista as assinaturas com o que aconteceu no mês', async () => {
    renderPage();

    const netflix = await screen.findByRole('listitem', { name: 'Netflix' });
    expect(within(netflix).getByText(/^prevista para/)).toBeInTheDocument();
    expect(within(netflix).getByText('rateio padrão')).toBeInTheDocument();
    expect(await within(netflix).findByText(/UNICLASS BLACK/)).toBeInTheDocument();
    const spotify = screen.getByRole('listitem', { name: 'Spotify' });
    expect(within(spotify).getByText(/^atrasada/)).toBeInTheDocument();
    // A receita fica na seção dela.
    const expenses = screen.getByRole('region', { name: 'assinaturas' });
    expect(within(expenses).queryByRole('listitem', { name: 'Salário' })).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'receitas' })).getByRole('listitem', {
        name: 'Salário',
      }),
    ).toBeInTheDocument();
  });

  it('mostra as receitas na seção delas', async () => {
    renderPage();

    const salary = await screen.findByRole('listitem', { name: 'Salário' });
    expect(within(salary).getByText(/^chegou em/)).toBeInTheDocument();
    const incomes = screen.getByRole('region', { name: 'receitas' });
    expect(within(incomes).queryByRole('listitem', { name: 'Netflix' })).not.toBeInTheDocument();
    // Só categorias de receita no formulário.
    const form = screen.getByRole('form', { name: 'nova receita recorrente' });
    const category = within(form).getByLabelText('Categoria');
    await waitFor(() =>
      expect(
        within(category)
          .getAllByRole('option')
          .map((option) => option.textContent),
      ).toEqual(['sem categoria', SALARY.name]),
    );
  });

  it('cadastra uma assinatura com rateio padrão', async () => {
    mockPostRequest('/recurrences', { recurrence: recurrence({ id: 'rec-new' }) }, 201);
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'nova assinatura' });
    await user.type(within(form).getByLabelText('Nome'), 'Disney');
    await user.type(within(form).getByLabelText('Valor'), '43,90');
    await user.type(within(form).getByLabelText('Dia do mês'), '12');
    await user.selectOptions(within(form).getByLabelText('Conta ou cartão'), CARD.id);
    await user.type(within(form).getByLabelText('Trecho da descrição'), 'disney');
    await user.selectOptions(within(form).getByLabelText('Categoria'), FOOD.id);
    await user.type(within(form).getByLabelText('Parte de Ana'), '20');
    expect(within(form).getByText(/^R\$\s23,90$/)).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'cadastrar' }));

    expect(post).toHaveBeenCalledWith('/recurrences', {
      kind: 'EXPENSE',
      name: 'Disney',
      amountCents: 4390,
      dayOfMonth: 12,
      accountId: CARD.id,
      contains: 'disney',
      tolerancePercent: 15,
      categoryId: FOOD.id,
      shares: [
        { personId: ANA.id, amountCents: 2000 },
        { personId: null, amountCents: 2390 },
      ],
      startMonth: null,
      endMonth: null,
    });
    await waitFor(() => expect(within(form).getByLabelText('Nome')).toHaveValue(''));
  });

  it('cadastra uma receita sem rateio, na conta escolhida', async () => {
    mockPostRequest('/recurrences', { recurrence: SALARY_RECURRENCE }, 201);
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'nova receita recorrente' });
    expect(within(form).queryByLabelText('Parte de Ana')).not.toBeInTheDocument();
    // O cartão não recebe salário.
    expect(
      within(within(form).getByLabelText('Conta')).queryByRole('option', { name: /UNICLASS/ }),
    ).not.toBeInTheDocument();
    await user.type(within(form).getByLabelText('Nome'), 'Salário');
    await user.type(within(form).getByLabelText('Valor'), '8.000');
    await user.type(within(form).getByLabelText('Dia do mês'), '5');
    await user.selectOptions(within(form).getByLabelText('Conta'), CHECKING.id);
    await user.type(within(form).getByLabelText('Trecho da descrição'), 'salario');
    await user.type(within(form).getByLabelText('Mês de início'), '2026-12');
    await user.click(within(form).getByRole('button', { name: 'cadastrar' }));

    expect(post).toHaveBeenCalledWith(
      '/recurrences',
      expect.objectContaining({
        kind: 'INCOME',
        amountCents: 800000,
        accountId: CHECKING.id,
        shares: null,
        startMonth: '2026-12',
      }),
    );
  });

  it('mostra o fixo do mês: o que já caiu de cada tipo e a agenda', async () => {
    renderPage();

    const expenses = await screen.findByRole('region', { name: 'assinaturas do mês' });
    expect(
      within(expenses).getByRole('heading', { name: '1 cobrança atrasou' }),
    ).toBeInTheDocument();
    // O total anima até o valor; quando a animação termina antes da leitura, ele
    // aparece duas vezes (no total e na linha). Basta que apareça.
    expect(await within(expenses).findAllByText(/^R\$\s77,80$/)).not.toHaveLength(0);
    expect(
      within(expenses).getByRole('meter', { name: 'assinaturas já cobradas' }),
    ).toHaveAttribute('aria-valuenow', '0');
    expect(within(expenses).getByText(/1 atrasada$/)).toBeInTheDocument();

    const incomes = screen.getByRole('region', { name: 'receitas do mês' });
    expect(within(incomes).getByRole('heading', { name: 'tudo já chegou' })).toBeInTheDocument();
    expect(within(incomes).getByRole('meter', { name: 'receitas já recebidas' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );

    const agenda = screen.getByRole('region', { name: 'o mês' });
    expect(
      within(agenda).getByRole('heading', { name: /^Spotify atrasou, era/ }),
    ).toBeInTheDocument();
    const marks = within(agenda).getAllByRole('button');
    expect(marks.map((mark) => mark.getAttribute('data-status'))).toEqual(['late', 'done', 'due']);
    expect(
      within(agenda).getByRole('button', { name: /^Salário · dia 5 · chegou/ }),
    ).toHaveAttribute('data-kind', 'in');
  });

  it('sem nada no mês, os cards dizem e a agenda some', async () => {
    mockGetRequest('/recurrences', { recurrences: [] });

    renderPage();

    const expenses = await screen.findByRole('region', { name: 'assinaturas do mês' });
    expect(
      within(expenses).getByRole('heading', { name: 'nenhuma assinatura este mês' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'o mês' })).not.toBeInTheDocument();
  });

  it('o card mostra o selo do mês, as mini barras e quando a cobrança subiu', async () => {
    const gym = recurrence({
      id: 'rec-gym',
      name: 'Academia',
      amountCents: 10000,
      occurrences: [
        occurrence({
          recurrenceId: 'rec-gym',
          month: monthsBefore(1),
          status: 'SEEN',
          amountCents: 12990,
          date: `${monthsBefore(1)}-06`,
        }),
        occurrence({ recurrenceId: 'rec-gym', amountCents: 10000 }),
      ],
    });
    mockGetRequest('/recurrences', { recurrences: [gym, NETFLIX, SPOTIFY] });

    renderPage();

    const tile = await screen.findByRole('listitem', { name: 'Academia' });
    expect(
      within(tile)
        .getByText(/^prevista para/)
        .closest('[data-status]'),
    ).toHaveAttribute('data-status', 'projected');
    const bars = within(tile).getByRole('group', { name: 'Academia, mês a mês' });
    expect(within(bars).getAllByRole('button')).toHaveLength(2);
    expect(within(tile).getByText(/^subiu para/)).toHaveTextContent(/R\$\s129,90/);
    const spotify = screen.getByRole('listitem', { name: 'Spotify' });
    expect(
      within(spotify)
        .getByText(/^atrasada/)
        .closest('[data-status]'),
    ).toHaveAttribute('data-status', 'bad');
  });

  it('as encerradas ficam recolhidas no fim da seção', async () => {
    const old = recurrence({
      id: 'rec-old',
      name: 'Antiga',
      endMonth: monthsBefore(2),
      occurrences: [],
    });
    mockGetRequest('/recurrences', { recurrences: [NETFLIX, old] });
    const user = userEvent.setup();

    renderPage();

    await screen.findByRole('listitem', { name: 'Netflix' });
    expect(screen.queryByRole('listitem', { name: 'Antiga' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ver a encerrada' }));
    const tile = screen.getByRole('listitem', { name: 'Antiga' });
    expect(within(tile).getByText('encerrada')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'esconder as encerradas' }));
    expect(screen.queryByRole('listitem', { name: 'Antiga' })).not.toBeInTheDocument();
  });

  it('confere o formulário antes de mandar', async () => {
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'nova assinatura' });
    await user.type(within(form).getByLabelText('Dia do mês'), '32');
    await user.type(within(form).getByLabelText('Trecho da descrição'), 'tv');
    await user.click(within(form).getByRole('button', { name: 'cadastrar' }));

    expect(await within(form).findByText('Dia de 1 a 31')).toBeInTheDocument();
    expect(within(form).getByText('Use pelo menos 3 letras da descrição')).toBeInTheDocument();
    expect(within(form).getByText('Use um valor como 12,50')).toBeInTheDocument();
    expect(post).not.toHaveBeenCalledWith('/recurrences', expect.anything());
  });

  it('mostra o motivo quando a API recusa', async () => {
    mockPostRequest(
      '/recurrences',
      {
        code: 'VALIDATION_ERROR',
        message: 'Dados inválidos',
        details: [{ field: 'categoryId', message: 'Use uma categoria de gasto' }],
      },
      422,
    );
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'nova assinatura' });
    await user.type(within(form).getByLabelText('Nome'), 'Disney');
    await user.type(within(form).getByLabelText('Valor'), '43,90');
    await user.type(within(form).getByLabelText('Dia do mês'), '12');
    await user.type(within(form).getByLabelText('Trecho da descrição'), 'disney');
    await user.click(within(form).getByRole('button', { name: 'cadastrar' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent('Use uma categoria de gasto');
  });

  it('edita uma assinatura com os valores dela', async () => {
    mockPatchRequest(`/recurrences/${NETFLIX.id}`, { recurrence: NETFLIX });
    const patch = vi.spyOn(api, 'patch');
    const user = userEvent.setup();

    renderPage();
    const netflix = await screen.findByRole('listitem', { name: 'Netflix' });
    await user.click(within(netflix).getByRole('button', { name: 'editar' }));
    const form = screen.getByRole('form', { name: 'editar Netflix' });
    expect(within(form).getByLabelText('Valor')).toHaveValue('55,90');
    expect(within(form).getByLabelText('Parte de Ana')).toHaveValue('27,95');
    await user.clear(within(form).getByLabelText('Dia do mês'));
    await user.type(within(form).getByLabelText('Dia do mês'), '21');
    await user.click(within(form).getByRole('button', { name: 'salvar' }));

    expect(patch).toHaveBeenCalledWith(
      `/recurrences/${NETFLIX.id}`,
      expect.objectContaining({
        dayOfMonth: 21,
        shares: [
          { personId: ANA.id, amountCents: 2795 },
          { personId: null, amountCents: 2795 },
        ],
      }),
    );
    await waitFor(() =>
      expect(screen.queryByRole('form', { name: 'editar Netflix' })).not.toBeInTheDocument(),
    );
  });

  it('exclui depois de confirmar', async () => {
    mockDeleteRequest(`/recurrences/${SPOTIFY.id}`);
    const remove = vi.spyOn(api, 'delete');
    const user = userEvent.setup();

    renderPage();
    const spotify = await screen.findByRole('listitem', { name: 'Spotify' });
    await user.click(within(spotify).getByRole('button', { name: 'excluir' }));
    expect(remove).not.toHaveBeenCalled();
    mockGetRequest('/recurrences', { recurrences: [NETFLIX, SALARY_RECURRENCE] });
    await act(async () => {
      await user.click(within(spotify).getByRole('button', { name: 'excluir de vez' }));
    });

    expect(remove).toHaveBeenCalledWith(`/recurrences/${SPOTIFY.id}`);
    await waitFor(() =>
      expect(screen.queryByRole('listitem', { name: 'Spotify' })).not.toBeInTheDocument(),
    );
  });
});
