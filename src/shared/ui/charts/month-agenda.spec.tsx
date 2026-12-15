import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonthAgenda, type IAgendaMark } from './month-agenda';

const MARKS: IAgendaMark[] = [
  { key: 'gym', day: 6, kind: 'out', status: 'done', label: 'ACADEMIA', cents: 9990 },
  { key: 'pay', day: 6, kind: 'in', status: 'done', label: 'SALARIO', cents: 500000 },
  { key: 'tv', day: 7, kind: 'out', status: 'late', label: 'STREAMING', cents: 2000 },
  { key: 'rent', day: 27, kind: 'out', status: 'due', label: 'ALUGUEL', cents: 100000 },
];
const format = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;

function renderAgenda(fmt = format) {
  return render(
    <MonthAgenda month="2026-12" today="2026-12-15" marks={MARKS} format={fmt} label="o mês" />,
  );
}

describe('MonthAgenda', () => {
  it('marca cada conta pelo lado e pela situação, com o detalhe no nome', () => {
    renderAgenda();

    const group = screen.getByRole('group', { name: 'o mês' });
    const gym = screen.getByRole('button', { name: 'ACADEMIA · dia 6 · cobrada · R$ 99.90' });
    expect(gym).toHaveAttribute('data-kind', 'out');
    expect(gym).toHaveAttribute('data-status', 'done');
    expect(screen.getByRole('button', { name: /^SALARIO · dia 6 · chegou/ })).toHaveAttribute(
      'data-kind',
      'in',
    );
    expect(screen.getByRole('button', { name: /^STREAMING · dia 7 · atrasada/ })).toHaveAttribute(
      'data-status',
      'late',
    );
    expect(
      screen.getByRole('button', { name: /^ALUGUEL · dia 27 · prevista/ }),
    ).toBeInTheDocument();
    expect(group.querySelector('[data-today]')).not.toBeNull();
  });

  it('dois perto um do outro, do mesmo lado, ficam em faixas diferentes', () => {
    renderAgenda();

    const top = (name: RegExp) => Number.parseFloat(screen.getByRole('button', { name }).style.top);
    expect(top(/^STREAMING/)).toBeGreaterThan(top(/^ACADEMIA/));
    expect(top(/^ALUGUEL/)).toBe(top(/^ACADEMIA/));
    expect(top(/^SALARIO/)).toBeLessThan(top(/^ACADEMIA/));
  });

  it('as setas andam entre as marcas e o foco mostra o detalhe', async () => {
    const user = userEvent.setup();
    renderAgenda();

    await user.tab();
    expect(screen.getByRole('button', { name: /^ACADEMIA/ })).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(screen.getByRole('button', { name: /^STREAMING/ })).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('STREAMING');
    expect(screen.getByRole('status')).toHaveTextContent('R$ 20.00');
  });

  it('com os valores ocultos, nada vaza', () => {
    const { container } = renderAgenda(() => 'R$ ••••');

    expect(container.textContent).not.toMatch(/\d\.\d{2}/);
    expect(screen.getByRole('button', { name: /^ACADEMIA/ })).toHaveAccessibleName(
      'ACADEMIA · dia 6 · cobrada · R$ ••••',
    );
  });
});
