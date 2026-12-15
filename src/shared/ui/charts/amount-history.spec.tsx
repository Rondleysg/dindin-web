import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AmountHistory, type IAmountMonth } from './amount-history';

const MONTHS: IAmountMonth[] = [
  { month: '2026-09', name: 'set', status: 'done', cents: 9990, text: 'cobrada em 06/09' },
  { month: '2026-10', name: 'out', status: 'missed', cents: 9990, text: 'não veio' },
  {
    month: '2026-11',
    name: 'nov',
    status: 'done',
    cents: 12990,
    high: true,
    text: 'cobrada em 06/11',
  },
  { month: '2026-12', name: 'dez', status: 'due', cents: 9990, text: 'prevista para 06/12' },
];
const format = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;

function renderChart(fmt = format) {
  return render(
    <AmountHistory months={MONTHS} expectedCents={9990} format={fmt} label="ACADEMIA, mês a mês" />,
  );
}

describe('AmountHistory', () => {
  it('uma barra por mês, com a situação, o valor e a linha do esperado', () => {
    const { container } = renderChart();

    expect(screen.getByRole('group', { name: 'ACADEMIA, mês a mês' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'set: cobrada em 06/09, R$ 99.90' })).toHaveAttribute(
      'data-status',
      'done',
    );
    expect(screen.getByRole('button', { name: 'out: não veio' })).toHaveAttribute(
      'data-status',
      'missed',
    );
    expect(screen.getByRole('button', { name: /^nov:/ })).toHaveAttribute('data-high', 'true');
    expect(screen.getByRole('button', { name: /^dez: prevista/ })).toHaveAttribute(
      'data-status',
      'due',
    );
    expect(container.querySelector('[data-expected]')).not.toBeNull();
  });

  it('o foco começa no mês mais novo e as setas andam', async () => {
    const user = userEvent.setup();
    renderChart();

    await user.tab();
    expect(screen.getByRole('button', { name: /^dez:/ })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getByRole('button', { name: /^nov:/ })).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('R$ 129.90');
  });

  it('com os valores ocultos, nada vaza', () => {
    const { container } = renderChart(() => 'R$ ••••');

    expect(container.textContent).not.toMatch(/\d\.\d{2}/);
    expect(screen.getByRole('button', { name: /^set:/ })).toHaveAccessibleName(
      'set: cobrada em 06/09, R$ ••••',
    );
  });
});
