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
  });

  it('mostra o limite usado e as faturas aberta e fechada de cada cartão', async () => {
    mockGetRequest('/cards', { cards: [card()] });

    renderPage();

    const tile = (await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' })).closest(
      'li',
    )!;
    const meter = within(tile).getByRole('meter', { name: /limite usado/ });
    expect(meter).toHaveAttribute('aria-valuenow', '45000');
    expect(meter).toHaveAttribute('aria-valuemax', '100000');
    expect(meter.nextElementSibling).toHaveTextContent(
      /usado R\$\s450,00\s*disponível R\$\s550,00 de R\$\s1\.000,00/,
    );

    const open = within(tile).getByRole('link', { name: /aberta · janeiro de 2027/ });
    expect(open).toHaveAttribute('href', '/cartoes/acc-card/2027-01');
    expect(open).toHaveTextContent('fecha 03/01');
    const closed = within(tile).getByRole('link', { name: /fechada · dezembro de 2026/ });
    expect(closed).toHaveTextContent('paga');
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

    expect(await screen.findByText(/pago R\$\s100,00 de R\$\s300,00/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /aberta/ })).not.toBeInTheDocument();
  });

  it('não desenha o limite quando o banco não manda', async () => {
    mockGetRequest('/cards', {
      cards: [card({ limitCents: null, availableCents: null, usedCents: null })],
    });

    renderPage();

    await screen.findByRole('heading', { name: 'UNICLASS BLACK •• 9437' });
    expect(screen.queryByRole('meter')).not.toBeInTheDocument();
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
