import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockPatchRequest, mockPostRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { ANA, BIA, balance, person } from '@test/open-finance-fixtures';
import { loan } from '@test/loan-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/pessoas' });
}

const ANA_OWING = person({
  balance: balance({ overdueCents: 4000, upcomingCents: 3000, outstandingCents: 7000 }),
});
const BIA_CREDIT = person({ ...BIA, balance: balance({ outstandingCents: -1000 }) });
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

  it('mostra quanto há a receber e o saldo de cada pessoa, do maior para o menor', async () => {
    renderPage();

    const summary = await screen.findByRole('region', { name: 'a receber' });
    // O crédito da Bia não abate o que a Ana deve.
    expect(
      within(summary).getByRole('heading', { name: /^Ana te deve R\$\s70,00$/ }),
    ).toBeInTheDocument();
    await waitFor(() => expect(summary).toHaveTextContent(/já vencido\s*R\$\s40,00/));
    expect(summary).toHaveTextContent(/a vencer\s*R\$\s30,00/);
    expect(summary).toHaveTextContent(/e você deve R\$\s10,00 a 1 pessoa/);

    const ranking = screen.getByRole('list', { name: 'quem te deve' });
    const rows = within(ranking).getAllByRole('listitem');
    expect(within(rows[0]!).getByRole('link', { name: 'Ana' })).toHaveAttribute(
      'href',
      `/pessoas/${ANA.id}`,
    );
    expect(rows[0]).toHaveTextContent(/vencido R\$\s40,00/);
    expect(rows[0]).toHaveTextContent(/a vencer R\$\s30,00/);
    expect(rows[0]).toHaveTextContent(/R\$\s70,00/);
    expect(rows[1]).toHaveTextContent(/Bia.*crédito de R\$\s10,00/);
    expect(screen.queryByRole('link', { name: 'Caio' })).not.toBeInTheDocument();
  });

  it('o empréstimo aberto aparece embaixo do nome, fora do saldo', async () => {
    mockGetRequest('/loans', { loans: [loan({ id: 'l-1', personId: ANA.id })] });

    renderPage();

    const link = await screen.findByRole('link', { name: /de empréstimo/ });
    expect(link).toHaveAttribute('href', '/emprestimos/l-1');
    expect(
      within(screen.getByRole('region', { name: 'a receber' })).getByRole('heading'),
    ).toHaveTextContent(/R\$\s70,00/);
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
