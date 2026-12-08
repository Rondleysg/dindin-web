import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { CARD, connection, movement, movementPage } from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

function renderPage(path = '/extrato') {
  return renderWithProviders(routes, { initialEntry: path });
}

function lastMovementsQuery(get: { readonly mock: { readonly calls: readonly unknown[][] } }) {
  const call = get.mock.calls.filter(([path]) => path === '/movements').at(-1);
  return (call?.[1] as { searchParams: Record<string, unknown> } | undefined)?.searchParams;
}

describe('MovementsPage', () => {
  beforeEach(() => {
    mockSignedIn();
    mockGetRequest('/connections', { connections: [connection()] });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('agrupa por dia e mostra valor, conta, método e parcela', async () => {
    mockGetRequest(
      '/movements',
      movementPage([
        movement({ date: '2026-12-07', description: 'PIZZARIA', status: 'PENDING', method: 'PIX' }),
        movement({ date: '2026-12-05', description: 'SALARIO', amountCents: 850000 }),
        movement({
          date: '2026-12-05',
          accountId: CARD.id,
          description: 'SMART FIT',
          amountCents: -8990,
          method: 'CARD',
          installment: { number: 2, total: 6 },
        }),
      ]),
    );

    renderPage();

    const seventh = await screen.findByRole('region', { name: /7 de dez/ });
    expect(within(seventh).getByText('PIZZARIA')).toBeInTheDocument();
    expect(within(seventh).getByText('pendente')).toBeInTheDocument();
    expect(within(seventh).getByText('GOLD Conta Corrente · pix')).toBeInTheDocument();

    const fifth = screen.getByRole('region', { name: /5 de dez/ });
    expect(within(fifth).getByText('+ R$ 8.500,00')).toBeInTheDocument();
    expect(within(fifth).getByText('− R$ 89,90')).toBeInTheDocument();
    expect(within(fifth).getByText('UNICLASS BLACK · cartão · parcela 2/6')).toBeInTheDocument();
    expect(screen.getByText('mostrando 3 de 3')).toBeInTheDocument();
  });

  it('marca como futura a parcela que o banco já lançou para depois de hoje', async () => {
    mockGetRequest(
      '/movements',
      movementPage([
        movement({ date: '2999-01-10', description: 'PARCELA 5/10', status: 'PENDING' }),
        movement({ date: '2000-01-10', description: 'COMPRA ANTIGA', status: 'PENDING' }),
      ]),
    );

    renderPage();

    const future = (await screen.findByText('PARCELA 5/10')).closest('li');
    const past = screen.getByText('COMPRA ANTIGA').closest('li');
    expect(within(future as HTMLElement).getByText('futuro')).toBeInTheDocument();
    expect(within(future as HTMLElement).queryByText('pendente')).not.toBeInTheDocument();
    expect(within(past as HTMLElement).getByText('pendente')).toBeInTheDocument();
  });

  it('filtra pela conta escolhida', async () => {
    mockGetRequest('/movements', movementPage([movement()]));
    const get = vi.spyOn(api, 'get');
    const user = userEvent.setup();

    const { router } = renderPage();
    await screen.findByText('CONDOMINIO EDIFICIO SOLAR');
    await user.selectOptions(screen.getByLabelText('Conta'), 'UNICLASS BLACK •••• 9437');

    await waitFor(() => expect(lastMovementsQuery(get)).toMatchObject({ accountId: CARD.id }));
    expect(router.state.location.search).toBe(`?conta=${CARD.id}`);
  });

  it('lê os filtros da URL', async () => {
    mockGetRequest('/movements', movementPage([]));
    const get = vi.spyOn(api, 'get');

    renderPage('/extrato?status=PENDING&de=2026-12-01&ate=2026-12-31');

    await screen.findByText('nenhum lançamento com esses filtros.');
    expect(lastMovementsQuery(get)).toEqual({
      status: 'PENDING',
      from: '2026-12-01',
      to: '2026-12-31',
      page: 1,
      pageSize: 50,
    });
    expect(screen.getByLabelText('Situação')).toHaveValue('PENDING');
  });

  it('carrega a próxima página', async () => {
    mockGetRequest(
      '/movements',
      movementPage([movement({ description: 'PRIMEIRA' })], { total: 2, pageSize: 1 }),
    );
    const get = vi.spyOn(api, 'get');
    const user = userEvent.setup();

    renderPage();
    await screen.findByText('PRIMEIRA');
    mockGetRequest(
      '/movements',
      movementPage([movement({ description: 'SEGUNDA', date: '2026-11-30' })], {
        page: 2,
        pageSize: 1,
        total: 2,
      }),
    );
    await user.click(screen.getByRole('button', { name: 'carregar mais' }));

    expect(await screen.findByText('SEGUNDA')).toBeInTheDocument();
    expect(lastMovementsQuery(get)).toMatchObject({ page: 2 });
    expect(screen.getByText('mostrando 2 de 2')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'carregar mais' })).not.toBeInTheDocument();
  });

  it('sem banco conectado, leva às conexões', async () => {
    mockGetRequest('/connections', { connections: [] });
    mockGetRequest('/movements', movementPage([]));

    renderPage();

    expect(await screen.findByRole('link', { name: 'conectar o primeiro' })).toHaveAttribute(
      'href',
      '/conexoes',
    );
    expect(screen.queryByText('nenhum lançamento com esses filtros.')).not.toBeInTheDocument();
  });

  it('avisa quando o extrato não carrega', async () => {
    mockGetRequest('/movements', { code: 'INTERNAL_ERROR', message: 'x' }, 500);

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar o extrato.',
    );
  });
});
