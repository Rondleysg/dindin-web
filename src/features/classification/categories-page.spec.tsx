import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  mockDeleteRequest,
  mockGetRequest,
  mockPatchRequest,
  mockPostRequest,
} from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { CATEGORIES, FOOD, rule } from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/categorias' });
}

describe('CategoriesPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/people', { people: [] });
    mockGetRequest('/categories', {
      categories: [...CATEGORIES, { ...FOOD, id: 'old', name: 'Antiga', archived: true }],
    });
    mockGetRequest('/rules', { rules: [] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('separa gastos de receitas e marca as arquivadas', async () => {
    renderPage();

    const expenses = await screen.findByRole('region', { name: 'gastos' });
    const income = screen.getByRole('region', { name: 'receitas' });
    expect(within(expenses).getByText('Alimentação')).toBeInTheDocument();
    expect(within(expenses).getByText('arquivada')).toBeInTheDocument();
    expect(within(income).getByText('Salário')).toBeInTheDocument();
    expect(await screen.findByText('nenhuma regra ainda.')).toBeInTheDocument();
  });

  it('cria uma categoria', async () => {
    mockPostRequest('/categories', { category: { ...FOOD, id: 'new', name: 'Futebol' } }, 201);
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'Nova categoria' });
    await user.type(within(form).getByLabelText('Nome'), 'Futebol');
    await user.click(screen.getByRole('button', { name: 'criar' }));

    expect(post).toHaveBeenCalledWith('/categories', { name: 'Futebol', kind: 'EXPENSE' });
    await waitFor(() => expect(within(form).getByLabelText('Nome')).toHaveValue(''));
  });

  it('mostra o motivo quando o nome já existe', async () => {
    mockPostRequest(
      '/categories',
      { code: 'BUSINESS_RULE_VIOLATION', message: 'Já existe uma categoria com esse nome' },
      409,
    );
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'Nova categoria' });
    await user.type(within(form).getByLabelText('Nome'), 'mercado');
    await user.click(screen.getByRole('button', { name: 'criar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Já existe uma categoria com esse nome',
    );
  });

  it('arquiva e desarquiva', async () => {
    mockPatchRequest(`/categories/${FOOD.id}`, { category: { ...FOOD, archived: true } });
    mockPatchRequest('/categories/old', { category: { ...FOOD, archived: false } });
    const patch = vi.spyOn(api, 'patch');
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'arquivar Alimentação' }));
    await user.click(screen.getByRole('button', { name: 'desarquivar Antiga' }));

    expect(patch).toHaveBeenCalledWith(`/categories/${FOOD.id}`, { archived: true });
    expect(patch).toHaveBeenCalledWith('/categories/old', { archived: false });
  });

  it('descreve as regras e apaga uma', async () => {
    mockGetRequest('/rules', {
      rules: [
        rule(),
        rule({
          id: 'rule-2',
          field: 'COUNTERPARTY',
          contains: 'EMPRESA',
          direction: 'IN',
          classification: 'INCOME',
          categoryId: null,
        }),
      ],
    });
    mockDeleteRequest('/rules/rule-1');
    const remove = vi.spyOn(api, 'delete');
    const user = userEvent.setup();

    renderPage();

    expect(
      await screen.findByText('saída em que a descrição contém “PADARIA” → Alimentação'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('entrada em que quem pagou ou recebeu contém “EMPRESA” → receita'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'apagar a regra “PADARIA”' }));

    expect(remove).toHaveBeenCalledWith('/rules/rule-1');
  });
});
