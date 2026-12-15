import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { formatCents } from '@shared/lib/format';
import { CalendarHeatmap, type IHeatDay } from './calendar-heatmap';

const DAYS: IHeatDay[] = [
  { date: '2026-12-01', cents: 0, inCents: 500_000, count: 1 },
  { date: '2026-12-05', cents: 40_000, inCents: 0, count: 7 },
  { date: '2026-12-06', cents: 10_000, inCents: 0, count: 2 },
];

function renderHeatmap({
  selected = null,
  onSelect = vi.fn(),
  format = formatCents,
}: {
  selected?: string | null;
  onSelect?: (date: string | null) => void;
  format?: (cents: number) => string;
} = {}) {
  render(
    <CalendarHeatmap
      month="2026-12"
      days={DAYS}
      today="2026-12-14"
      selected={selected}
      onSelect={onSelect}
      format={format}
      label="o mês"
    />,
  );
  return within(screen.getByRole('group', { name: 'o mês' })).getAllByRole('button');
}

describe('CalendarHeatmap', () => {
  it('um botão por dia, o dia mais caro no degrau mais forte, e o detalhe do mais caro', () => {
    const days = renderHeatmap();

    expect(days).toHaveLength(31);
    expect(days[4]).toHaveAttribute('data-level', '4');
    expect(days[5]).toHaveAttribute('data-level', '1');
    expect(days[0]).toHaveAttribute('data-level', '0');
    expect(days[13]).toHaveAttribute('data-today', 'true');
    expect(days[4]).toHaveAccessibleName(/5 de dez.*saiu R\$\s400,00 · 7 lançamentos$/);
    expect(screen.getByRole('status')).toHaveTextContent(/5 de dez.*saiu R\$\s400,00/);
    expect(days[0]).toHaveAccessibleName(/entrou R\$\s5\.000,00/);
    expect(days[20]).toHaveAccessibleName(/21 de dez.*: nenhum lançamento$/);
  });

  it('dezembro de 2026 começa numa terça: dois espaços antes do dia 1', () => {
    renderHeatmap();

    const grid = screen.getAllByRole('button')[0]!.parentElement!;
    expect([...grid.children].slice(0, 3).map((cell) => cell.tagName)).toEqual([
      'SPAN',
      'SPAN',
      'BUTTON',
    ]);
  });

  it('clicar escolhe o dia, e clicar no escolhido volta ao mês', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    const days = renderHeatmap({ onSelect });

    await user.click(days[5]!);
    expect(onSelect).toHaveBeenLastCalledWith('2026-12-06');
  });

  it('o dia escolhido fica marcado, e clicar nele de novo volta ao mês', async () => {
    const onSelect = vi.fn();
    const user = userEvent.setup();
    const days = renderHeatmap({ selected: '2026-12-06', onSelect });

    expect(days[5]).toHaveAttribute('aria-pressed', 'true');
    await user.click(days[5]!);
    expect(onSelect).toHaveBeenLastCalledWith(null);
  });

  it('as setas andam um dia, e para cima ou para baixo uma semana', async () => {
    const user = userEvent.setup();
    const days = renderHeatmap();

    days[13]!.focus();
    await user.keyboard('{ArrowRight}');
    expect(days[14]).toHaveFocus();
    await user.keyboard('{ArrowUp}');
    expect(days[7]).toHaveFocus();
  });

  it('com os valores ocultos, nenhum valor aparece', () => {
    const days = renderHeatmap({ format: () => 'R$ ••••' });

    for (const day of days) expect(day.getAttribute('aria-label')).not.toMatch(/\d,\d{2}/);
    expect(screen.getByRole('status')).not.toHaveTextContent(/\d,\d{2}/);
  });
});
