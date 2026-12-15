import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockGetRequest } from '@mocks/server';
import { renderWithProviders } from '@test/render-with-providers';
import { mockSignedIn } from '@test/auth-fixtures';
import { billSummary, card } from '@test/open-finance-fixtures';
import { routes } from '@app/routes';

function renderPage() {
  return renderWithProviders(routes, { initialEntry: '/cartoes' });
}

describe('CardsPage', () => {
  beforeEach(() => {
    mockSignedIn();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-30T15:00:00Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra o limite usado e as faturas aberta e fechada de cada cartão', async () => {
    mockGetRequest('/cards', { cards: [card()] });

    renderPage();

    const tile = (await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' })).closest(
      'li',
    )!;
    const meter = within(tile).getByRole('meter', { name: /limite usado/ });
    expect(meter).toHaveAttribute('aria-valuenow', '45');
    expect(meter).toHaveAttribute('data-tone', 'neutral');
    expect(meter.nextElementSibling).toHaveTextContent(
      /usado R\$\s450,00\s*disponível R\$\s550,00 de R\$\s1\.000,00/,
    );

    const open = within(tile).getByRole('link', { name: /aberta · janeiro de 2027/ });
    expect(open).toHaveAttribute('href', '/cartoes/acc-card/2027-01');
    expect(within(open).getByText('fecha em 4 dias')).toBeInTheDocument();
    const closed = within(tile).getByRole('link', { name: /fechada · dezembro de 2026/ });
    expect(within(closed).getByText('paga').closest('[data-status]')).toHaveAttribute(
      'data-status',
      'good',
    );
  });

  it('o destaque soma o que falta pagar e diz quando vence a próxima', async () => {
    mockGetRequest('/cards', {
      cards: [
        card({
          lastClosedBill: billSummary({ payment: 'UNPAID', paidCents: 0, dueDate: '2027-01-02' }),
        }),
        card({
          id: 'card-2',
          name: 'OUTRO',
          numberLast4: '1111',
          limitCents: 100000,
          usedCents: 95000,
          availableCents: 5000,
          openBill: null,
          lastClosedBill: billSummary({
            payment: 'OVERDUE',
            paidCents: 5000,
            dueDate: '2026-12-26',
          }),
        }),
      ],
    });

    renderPage();

    // 300 sem pagar + 450 da aberta + 250 que falta da atrasada.
    const hero = await screen.findByRole('region', { name: 'a pagar' });
    expect(
      within(hero).getByRole('heading', { name: /^1 fatura atrasada: R\$\s250,00$/ }),
    ).toBeInTheDocument();
    expect(hero).toHaveTextContent(/R\$\s550,00 em faturas fechadas · R\$\s450,00 nas abertas/);
    expect(within(hero).getByRole('img', { name: 'a pagar, por cartão' })).toBeInTheDocument();

    const first = screen.getByRole('region', { name: 'vence primeiro' });
    expect(first).toHaveTextContent('UNICLASS BLACK · vence em 3 dias');
    const overdue = screen.getByRole('region', { name: 'atrasado' });
    expect(within(overdue).getByText('em 1 cartão')).toBeInTheDocument();
    // Somando os dois: 1.400 de 2.000, e o cartão quase no limite fica em vermelho.
    expect(
      within(screen.getByRole('region', { name: 'limite usado' })).getByRole('meter'),
    ).toHaveAttribute('aria-valuenow', '70');
    expect(screen.getByRole('meter', { name: 'limite usado de OUTRO •• 1111' })).toHaveAttribute(
      'data-tone',
      'attention',
    );
    expect(screen.getByText('atrasada há 4 dias').closest('[data-status]')).toHaveAttribute(
      'data-status',
      'bad',
    );
    // O cartão atrasado vem primeiro.
    const tiles = within(screen.getByRole('list', { name: 'cartões' })).getAllByRole('heading');
    expect(tiles.map((tile) => tile.textContent)).toEqual([
      'OUTRO •• 1111',
      'UNICLASS BLACK •• 9437',
    ]);
  });

  it('sem nada a pagar nem atrasado, diz isso em vez de mostrar zero', async () => {
    mockGetRequest('/cards', { cards: [card({ openBill: null })] });

    renderPage();

    const hero = await screen.findByRole('region', { name: 'a pagar' });
    expect(within(hero).getByRole('heading', { name: 'nada a pagar agora' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'atrasado' })).getByText('nada atrasado'),
    ).toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'vence primeiro' })).getByText('nada a vencer'),
    ).toBeInTheDocument();
  });

  it('mostra quanto falta numa fatura paga em parte', async () => {
    mockGetRequest('/cards', {
      cards: [
        card({
          openBill: null,
          lastClosedBill: billSummary({ paidCents: 10000, payment: 'PARTIAL' }),
        }),
      ],
    });

    renderPage();

    expect(await screen.findByText(/^falta R\$\s200,00$/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /aberta/ })).not.toBeInTheDocument();
  });

  it('não desenha o limite quando o banco não manda', async () => {
    mockGetRequest('/cards', {
      cards: [card({ limitCents: null, availableCents: null, usedCents: null })],
    });

    renderPage();

    await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' });
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
    expect(
      within(screen.getByRole('region', { name: 'limite usado' })).getByText('o banco não informa'),
    ).toBeInTheDocument();
  });

  it('manda conectar um banco quando não há cartão', async () => {
    mockGetRequest('/cards', { cards: [] });

    renderPage();

    const empty = await screen.findByText(/nenhum cartão ainda/);
    expect(within(empty).getByRole('link', { name: 'conexões' })).toHaveAttribute(
      'href',
      '/conexoes',
    );
  });

  it('o cartãozinho fica na cor do banco, com o logo e o texto legível; o resto, neutro', async () => {
    mockGetRequest('/cards', {
      cards: [
        card({
          institution: {
            name: 'Banco Roxo',
            imageUrl: 'https://example.com/roxo.svg',
            primaryColor: '820AD1',
          },
        }),
      ],
    });

    renderPage();

    const art = (await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' }))
      .parentElement!;
    const tile = art.closest('li')!;
    expect(art).toHaveAttribute('data-bank-color', '#820ad1');
    expect(art).toHaveStyle({ backgroundColor: '#820ad1' });
    // Só o cartãozinho leva a cor: o tile segue neutro.
    expect(tile).toHaveClass('bg-surface');
    expect(tile).not.toHaveAttribute('style');
    // Roxo escuro: texto claro.
    expect(art).toHaveClass('text-white');
    expect(art.querySelector('img')).toHaveAttribute('src', 'https://example.com/roxo.svg');
    // O limite segue com os mesmos limiares.
    expect(within(tile).getByRole('meter', { name: /limite usado/ })).toHaveAttribute(
      'data-tone',
      'neutral',
    );
  });

  it('cor clara pede texto escuro; sem cor, o cartão fica neutro', async () => {
    mockGetRequest('/cards', {
      cards: [
        card({ institution: { name: 'Banco Amarelo', imageUrl: null, primaryColor: 'FFD60A' } }),
        card({ id: 'card-2', name: 'OUTRO', numberLast4: '1111' }),
      ],
    });

    renderPage();

    const yellow = (await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' }))
      .parentElement!;
    expect(yellow).toHaveClass('text-[#141414]');
    const neutral = screen.getByRole('heading', { name: 'OUTRO •• 1111' }).parentElement!;
    expect(neutral).not.toHaveAttribute('data-bank-color');
    expect(neutral).toHaveClass('bg-ink');
  });

  it('avisa quando a API falha', async () => {
    mockGetRequest('/cards', { code: 'INTERNAL', message: 'falhou' }, 500);

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os cartões.',
    );
  });

  it('mostra o esqueleto enquanto carrega e tenta de novo depois de um erro', async () => {
    mockGetRequest('/cards', { code: 'INTERNAL', message: 'falhou' }, 500);
    const user = userEvent.setup();

    renderPage();

    expect(
      await screen.findByRole('status', { name: 'carregando os cartões' }),
    ).toBeInTheDocument();
    await screen.findByRole('alert');

    mockGetRequest('/cards', { cards: [card()] });
    await user.click(screen.getByRole('button', { name: 'tentar de novo' }));

    expect(
      await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
