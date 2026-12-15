import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { formatCents } from '@shared/lib/format';
import { type IMonthBar, MonthBars } from './month-bars';

const MONTHS: IMonthBar[] = [
  { key: '2026-12', label: 'dez', cents: 30000, kind: 'past', state: 'paga', href: '/f/2026-12' },
  {
    key: '2027-01',
    label: 'jan/27',
    cents: 45000,
    kind: 'current',
    state: 'aberta',
    href: '/f/2027-01',
  },
  {
    key: '2027-02',
    label: 'fev/27',
    cents: 15000,
    kind: 'future',
    state: 'futura',
    href: '/f/2027-02',
  },
];

function renderBars(format: (cents: number) => string = formatCents) {
  return render(
    <MemoryRouter>
      <MonthBars months={MONTHS} selected="2027-01" format={format} label="faturas" />
    </MemoryRouter>,
  );
}

describe('MonthBars', () => {
  it('liga cada barra à sua fatura e marca a da tela', () => {
    renderBars();

    const links = within(screen.getByRole('navigation', { name: 'faturas' })).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/f/2026-12',
      '/f/2027-01',
      '/f/2027-02',
    ]);
    expect(links[1]).toHaveAttribute('aria-current', 'page');
    expect(links.map((link) => link.dataset.kind)).toEqual(['past', 'current', 'future']);
    expect(links[2]).toHaveAccessibleName(/^fev\/27: R\$\s150,00, futura$/);
    expect(screen.getByRole('status')).toHaveTextContent(/jan\/27 · R\$\s450,00 · aberta/);
  });

  it('o detalhe segue a barra sob o mouse', async () => {
    const user = userEvent.setup();
    renderBars();

    await user.hover(screen.getByRole('link', { name: /^dez/ }));

    expect(screen.getByRole('status')).toHaveTextContent(/dez · R\$\s300,00 · paga/);
  });

  it('com os valores ocultos, nenhum valor aparece', () => {
    renderBars(() => 'R$ ••••');

    expect(screen.getByRole('navigation', { name: 'faturas' })).not.toHaveTextContent(
      /\d{2},\d{2}/,
    );
    expect(screen.getByRole('status')).toHaveTextContent('jan/27 · R$ •••• · aberta');
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('aria-label')).not.toMatch(/\d{2},\d{2}/);
    }
  });
});
