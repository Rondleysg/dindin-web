import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest, mockPutRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import {
  ANA,
  CARD,
  CATEGORIES,
  OPEN_BILL,
  TV_PURCHASE,
  billDetail,
  billSummary,
  card,
} from '@test/open-finance-fixtures';
import { routes } from '@app/routes';
import { api } from '@shared/lib/api-client';

const BILLS_PATH = `/cards/${CARD.id}/bills`;

function renderPage(month = '2027-01') {
  return renderWithProviders(routes, { initialEntry: `/cartoes/${CARD.id}/${month}` });
}

describe('BillPage', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T15:00:00Z') });
    mockSignedIn();
    mockGetRequest('/people', { people: [] });
    mockGetRequest('/categories', { categories: CATEGORIES });
    mockGetRequest(BILLS_PATH, { card: card(), bills: [OPEN_BILL, billSummary()] });
  });

  it('resume a fatura aberta e lista os lançamentos', async () => {
    mockGetRequest(`${BILLS_PATH}/2027-01`, billDetail());

    renderPage();

    expect(
      await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' }),
    ).toBeInTheDocument();
    const summary = screen.getByRole('region', { name: 'resumo da fatura' });
    expect(within(summary).getByText('fatura aberta')).toBeInTheDocument();
    expect(within(summary).getByRole('heading', { name: 'fecha em 4 dias' })).toBeInTheDocument();
    await waitFor(() => expect(summary).toHaveTextContent(/R\$\s?450,00/));
    expect(within(summary).getByText(/fecha 03\/01 · vence 10\/01/)).toBeInTheDocument();

    // A parcela 2/3 é de compra antiga; o estorno fica fora das fatias.
    const parts = screen.getByRole('region', { name: 'do que é feita' });
    expect(
      within(parts).getByRole('heading', { name: 'tudo é parcela antiga' }),
    ).toBeInTheDocument();
    expect(within(parts).getByText(/de estornos e créditos/)).toHaveTextContent(
      /−\s?R\$\s30,00 de estornos e créditos/,
    );

    const items = screen.getByRole('list', { name: 'lançamentos da fatura' });
    expect(within(items).getByText('LOJA DE TV')).toBeInTheDocument();
    expect(within(items).getByText('ESTORNO MERCADO')).toBeInTheDocument();
    expect(within(items).getByText(/22\/12 às 09:15/)).toBeInTheDocument();
    // O estorno é bom para mim: verde e com seta.
    expect(within(items).getByText(/^\+ R\$\s30,00$/).parentElement).toHaveClass('text-good');
  });

  it('o cabeçalho ganha a faixa na cor do banco', async () => {
    mockGetRequest(
      `${BILLS_PATH}/2027-01`,
      billDetail({
        card: card({ institution: { name: 'Banco Roxo', imageUrl: null, primaryColor: '820ad1' } }),
      }),
    );

    const { container } = renderPage();

    await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' });
    expect(container.querySelector('[data-bank-color]')).toHaveStyle({
      backgroundColor: '#820ad1',
    });
  });

  it('sem cor do banco, sem faixa', async () => {
    mockGetRequest(`${BILLS_PATH}/2027-01`, billDetail());

    const { container } = renderPage();

    await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' });
    expect(container.querySelector('[data-bank-color]')).toBeNull();
  });

  it('marca a fatura atual na faixa de meses, da mais velha para a mais nova', async () => {
    mockGetRequest(`${BILLS_PATH}/2027-01`, billDetail());

    renderPage();

    const strip = await screen.findByRole('navigation', { name: 'faturas' });
    const links = within(strip).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/cartoes/acc-card/2026-12',
      '/cartoes/acc-card/2027-01',
    ]);
    expect(links[1]).toHaveAttribute('aria-current', 'page');
  });

  it('abre as parcelas da compra, com as que ainda vão cair marcadas como projetadas', async () => {
    mockGetRequest(`${BILLS_PATH}/2027-01`, billDetail());
    const user = userEvent.setup();

    renderPage();
    const toggle = await screen.findByRole('button', { name: 'parcela 2/3' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const track = screen.getByRole('group', { name: 'parcelas de LOJA DE TV' });
    const dots = within(track).getAllByRole('button');
    expect(dots.map((dot) => dot.getAttribute('aria-label'))).toEqual([
      '2/3, jan/27, R$ 150,00, lançada',
      '3/3, fev/27, R$ 150,00, projetada',
    ]);
    expect(dots.map((dot) => dot.dataset.status)).toEqual(['PAID', 'PENDING']);
    // A parcela desta fatura ganha o anel.
    expect(dots[0]).toHaveClass('outline-brand');
    expect(within(track.parentElement!).getByRole('status')).toHaveTextContent(
      /próxima: 3\/3 · fev\/27 · R\$\s150,00 · projetada/,
    );
    expect(screen.getByText('a 1ª parcela é de antes do histórico.')).toBeInTheDocument();
    expect(screen.getByText(/total estimado/)).toHaveTextContent('R$ 450,00');

    await user.click(toggle);
    expect(screen.queryByRole('group', { name: 'parcelas de LOJA DE TV' })).not.toBeInTheDocument();
  });

  it('mostra a parcela projetada numa fatura futura', async () => {
    mockGetRequest(
      `${BILLS_PATH}/2027-02`,
      billDetail({
        bill: billSummary({
          month: '2027-02',
          state: 'FUTURE',
          source: 'DERIVED',
          totalCents: 15000,
          itemsCents: 15000,
          minimumCents: null,
          paidCents: null,
          payment: null,
          movementCount: 0,
          projectedCount: 1,
        }),
        previousMonth: '2027-01',
        nextMonth: null,
        items: [
          {
            kind: 'PROJECTED',
            purchaseKey: TV_PURCHASE.key,
            description: 'LOJA DE TV',
            amountCents: -15000,
            installment: { number: 3, total: 3 },
          },
        ],
      }),
    );

    renderPage('2027-02');

    const items = await screen.findByRole('list', { name: 'lançamentos da fatura' });
    expect(within(items).getByText('projetada').closest('[data-status]')).toHaveAttribute(
      'data-status',
      'projected',
    );
    expect(within(items).getByRole('button', { name: 'parcela 3/3' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /→/ })).not.toBeInTheDocument();
  });

  it('mostra a assinatura prevista que ainda não foi cobrada', async () => {
    mockGetRequest(
      `${BILLS_PATH}/2027-02`,
      billDetail({
        bill: billSummary({
          month: '2027-02',
          state: 'FUTURE',
          source: 'DERIVED',
          totalCents: 5590,
          itemsCents: 5590,
          minimumCents: null,
          paidCents: null,
          payment: null,
          movementCount: 0,
          expectedCount: 1,
        }),
        previousMonth: '2027-01',
        nextMonth: null,
        items: [
          {
            kind: 'EXPECTED',
            recurrenceId: 'rec-netflix',
            description: 'Netflix',
            date: '2027-01-20',
            amountCents: -5590,
          },
        ],
      }),
    );

    renderPage('2027-02');

    const items = await screen.findByRole('list', { name: 'lançamentos da fatura' });
    expect(within(items).getByText('Netflix')).toBeInTheDocument();
    expect(within(items).getByText('assinatura prevista').closest('[data-status]')).toHaveAttribute(
      'data-status',
      'projected',
    );
    expect(within(items).getByText('esperada em 20/01')).toBeInTheDocument();
    expect(within(items).getByText(/^− R\$\s55,90$/)).toBeInTheDocument();
    // A prevista não se rateia nem se classifica: ainda não é um lançamento.
    expect(within(items).queryByRole('button', { name: /Ratear/ })).not.toBeInTheDocument();
  });

  it('mostra o pagamento parcial e põe a diferença do banco como encargos', async () => {
    mockGetRequest(
      `${BILLS_PATH}/2026-12`,
      billDetail({
        bill: billSummary({
          totalCents: 31000,
          itemsCents: 30000,
          charges: [{ type: 'IOF', amountCents: 1000 }],
          paidCents: 10000,
          payment: 'PARTIAL',
        }),
        previousMonth: null,
        nextMonth: '2027-01',
      }),
    );

    renderPage('2026-12');

    const summary = await screen.findByRole('region', { name: 'resumo da fatura' });
    expect(within(summary).getByText('fatura fechada')).toBeInTheDocument();
    expect(
      within(summary).getByRole('heading', { name: /^falta pagar R\$\s210,00$/ }),
    ).toBeInTheDocument();
    expect(within(summary).getByText(/mínimo R\$\s45,00/)).toBeInTheDocument();
    expect(within(summary).getByRole('meter', { name: 'pago da fatura' })).toHaveAttribute(
      'aria-valuenow',
      '32',
    );

    // A diferença entre o total do banco e os lançamentos vira a fatia de encargos.
    const parts = screen.getByRole('region', { name: 'do que é feita' });
    expect(
      within(parts).getByRole('heading', { name: '94% é parcela antiga' }),
    ).toBeInTheDocument();
    expect(within(parts).getByText('encargos')).toBeInTheDocument();
    expect(within(parts).getByLabelText('encargos')).toHaveTextContent('IOF R$ 10,00');
  });

  it('diz quando a fatura está vazia', async () => {
    mockGetRequest(`${BILLS_PATH}/2027-01`, billDetail({ items: [], purchases: [] }));

    renderPage();

    expect(await screen.findByText('nada nesta fatura.')).toBeInTheDocument();
  });

  it('avisa quando a fatura não existe', async () => {
    mockGetRequest(
      `${BILLS_PATH}/2030-01`,
      { code: 'NOT_FOUND', message: 'Fatura não encontrada' },
      404,
    );

    renderPage('2030-01');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar esta fatura.',
    );
  });

  it('rateia a compra inteira a partir de uma parcela da fatura', async () => {
    mockGetRequest('/people', { people: [ANA] });
    mockGetRequest(`${BILLS_PATH}/2027-01`, billDetail());
    mockPutRequest('/movements/mov-tv-2/split', {
      split: { scope: 'PURCHASE', purchaseKey: TV_PURCHASE.key, shares: [] },
    });
    const put = vi.spyOn(api, 'put');
    const user = userEvent.setup();

    renderPage();
    await user.click(await screen.findByRole('button', { name: 'Ratear LOJA DE TV' }));
    const editor = screen.getByRole('region', { name: 'Ratear LOJA DE TV' });
    expect(within(editor).getByText(/total estimado R\$\s450,00/)).toBeInTheDocument();
    await user.click(within(editor).getByRole('checkbox', { name: 'Ana' }));
    await user.click(within(editor).getByRole('button', { name: 'dividir igual' }));
    await user.click(within(editor).getByRole('button', { name: 'salvar rateio' }));

    expect(put).toHaveBeenCalledWith('/movements/mov-tv-2/split', {
      shares: [
        { personId: ANA.id, amountCents: 22500 },
        { personId: null, amountCents: 22500 },
      ],
    });
    put.mockRestore();
  });
});
