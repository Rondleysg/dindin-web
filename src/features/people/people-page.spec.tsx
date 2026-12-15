import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockPatchRequest, mockPostRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import {
  ANA,
  BIA,
  THIS_MONTH,
  balance,
  monthItem,
  person,
  personMonth,
} from '@test/open-finance-fixtures';
import { shiftMonth } from '@shared/lib/format';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/pessoas' });
}

const ANA_OWING = person({
  balance: balance({ overdueCents: 4000, upcomingCents: 9000, outstandingCents: 13000 }),
  month: personMonth({
    toChargeCents: 7000,
    dueCents: 3000,
    overdueCents: 4000,
    nextDueDate: '2026-12-10',
    items: [
      monthItem({ dueDate: '2026-11-10', amountCents: 4000, totalCents: 4000, overdue: true }),
      monthItem({
        kind: 'LOAN',
        description: 'empréstimo',
        amountCents: 3000,
        totalCents: 3000,
        installment: { number: 1, total: 3 },
        loan: { id: 'l-1', principalCents: 9000 },
      }),
    ],
  }),
});
const BIA_CREDIT = person({
  ...BIA,
  balance: balance({ outstandingCents: -1000 }),
  month: personMonth({ creditCents: 1000 }),
});
const CAIO_ARCHIVED = person({ id: 'p-caio', name: 'Caio', archived: true });

describe('PeoplePage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/people', { people: [ANA_OWING, BIA_CREDIT, CAIO_ARCHIVED] });
    mockGetRequest('/settings', { settings: { startDate: null } });
    mockGetRequest('/loans', { loans: [] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('mostra quanto cobrar no mês e de cada pessoa, do maior para o menor', async () => {
    renderPage();

    const summary = await screen.findByRole('region', { name: 'a cobrar no mês' });
    expect(
      within(summary).getByRole('heading', { name: /^cobrar R\$\s70,00 de Ana em / }),
    ).toBeInTheDocument();
    await waitFor(() => expect(summary).toHaveTextContent(/a vencer no mês\s*R\$\s30,00/));
    expect(summary).toHaveTextContent(/já vencido\s*R\$\s40,00/);
    expect(summary).toHaveTextContent(/e você deve R\$\s10,00 a 1 pessoa/);

    const ranking = screen.getByRole('list', { name: 'quanto cobrar de cada um' });
    const rows = within(ranking).getAllByRole('listitem');
    expect(within(rows[0]!).getByRole('link', { name: 'Ana' })).toHaveAttribute(
      'href',
      `/pessoas/${ANA.id}?mes=${THIS_MONTH}`,
    );
    expect(rows[0]).toHaveTextContent(/atrasado R\$\s40,00/);
    expect(rows[0]).toHaveTextContent(/vence 10\/12/);
    expect(rows[0]).toHaveTextContent(/R\$\s30,00 de empréstimo/);
    expect(rows[0]).toHaveTextContent(/R\$\s70,00/);
    expect(rows[1]).toHaveTextContent(/Bia.*crédito de R\$\s10,00/);
    expect(screen.queryByRole('link', { name: 'Caio' })).not.toBeInTheDocument();
  });

  it('copia a cobrança do mês e troca de mês pelas setas', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const get = vi.spyOn(api, 'get');

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'copiar a cobrança de Ana' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/^Oi, Ana! O total de /));
    expect(screen.getByRole('button', { name: 'copiar a cobrança de Ana' })).toHaveTextContent(
      'cobrança copiada',
    );
    expect(
      screen.queryByRole('button', { name: 'copiar a cobrança de Bia' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'próximo mês' }));
    await waitFor(() =>
      expect(get).toHaveBeenCalledWith(`/people?month=${shiftMonth(THIS_MONTH, 1)}`),
    );
  });

  it('desarquiva quem está arquivado', async () => {
    mockPatchRequest(`/people/${CAIO_ARCHIVED.id}`, { person: CAIO_ARCHIVED });
    const patch = vi.spyOn(api, 'patch');
    const user = userEvent.setup();

    renderPage();
    const archived = await screen.findByRole('region', { name: 'arquivadas' });
    await user.click(within(archived).getByRole('button', { name: 'desarquivar' }));

    expect(patch).toHaveBeenCalledWith(`/people/${CAIO_ARCHIVED.id}`, { archived: false });
  });

  it('cadastra uma pessoa com o saldo da data de início', async () => {
    mockPostRequest('/people', { person: person({ id: 'p-davi', name: 'Davi' }) });
    const post = vi.spyOn(api, 'post');
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'Nova pessoa' });
    await user.type(within(form).getByLabelText('Nome'), 'Davi');
    await user.type(within(form).getByLabelText('Saldo na data de início'), '25,50');
    await user.selectOptions(within(form).getByLabelText('Quem deve'), 'eu devo à pessoa');
    await user.click(within(form).getByRole('button', { name: 'criar' }));

    expect(post).toHaveBeenCalledWith('/people', { name: 'Davi', openingBalanceCents: -2550 });
    await waitFor(() => expect(within(form).getByLabelText('Nome')).toHaveValue(''));
  });

  it('mostra o motivo quando o nome já existe', async () => {
    mockPostRequest(
      '/people',
      { code: 'BUSINESS_RULE_VIOLATION', message: 'Já existe uma pessoa com esse nome' },
      409,
    );
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'Nova pessoa' });
    await user.type(within(form).getByLabelText('Nome'), 'Ana');
    await user.click(within(form).getByRole('button', { name: 'criar' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent(
      'Já existe uma pessoa com esse nome',
    );
  });

  it('salva a data de início e volta a contar tudo', async () => {
    mockPatchRequest('/settings', { settings: { startDate: '2026-12-01' } });
    const patch = vi.spyOn(api, 'patch');
    const user = userEvent.setup();

    renderPage();
    const form = await screen.findByRole('form', { name: 'Data de início' });
    expect(within(form).getByText(/sem data de início/)).toBeInTheDocument();
    await user.type(within(form).getByLabelText('A partir de'), '2026-12-01');
    // Depois de salvar, a leitura de novo já traz a data.
    mockGetRequest('/settings', { settings: { startDate: '2026-12-01' } });
    await user.click(within(form).getByRole('button', { name: 'salvar' }));
    expect(patch).toHaveBeenCalledWith('/settings', { startDate: '2026-12-01' });

    mockPatchRequest('/settings', { settings: { startDate: null } });
    await user.click(await within(form).findByRole('button', { name: 'contar tudo' }));
    expect(patch).toHaveBeenLastCalledWith('/settings', { startDate: null });
  });

  it('sem ninguém, convida a cadastrar', async () => {
    mockGetRequest('/people', { people: [] });

    renderPage();

    expect(await screen.findByText(/ninguém ainda/)).toBeInTheDocument();
  });
});
