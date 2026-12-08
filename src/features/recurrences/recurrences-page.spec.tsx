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
    // A receita fica na outra aba.
    expect(screen.queryByRole('listitem', { name: 'Salário' })).not.toBeInTheDocument();
    expect(screen.getByText(/^R\$\s77,80$/)).toBeInTheDocument();
  });

  it('mostra as receitas na aba delas', async () => {
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('tab', { name: 'receitas' }));

    const salary = screen.getByRole('listitem', { name: 'Salário' });
    expect(within(salary).getByText(/^chegou em/)).toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: 'Netflix' })).not.toBeInTheDocument();
    // Só categorias de receita no formulário.
    const form = screen.getByRole('form', { name: 'nova receita recorrente' });
    const options = within(within(form).getByLabelText('Categoria')).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual(['sem categoria', SALARY.name]);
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
    await user.click(await screen.findByRole('tab', { name: 'receitas' }));
    const form = screen.getByRole('form', { name: 'nova receita recorrente' });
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
