import { fireEvent, render, screen, within } from '@testing-library/react';
import { formatCents, HIDDEN_MONEY } from '@shared/lib/format';
import { PlanVsActualBars, type IPlanMonth } from './plan-vs-actual-bars';

const MONTHS: IPlanMonth[] = [
  { key: '2026-11', label: 'nov', planned: 10_000, actual: 10_000 },
  {
    key: '2026-12',
    label: 'dez',
    planned: 20_000,
    actual: 5_000,
    details: [{ label: 'de lucro', cents: 1_000 }],
  },
  { key: '2027-01', label: 'jan/27', planned: 20_000, actual: 0 },
];

describe('PlanVsActualBars', () => {
  it('cada mês diz o previsto e, até hoje, o recebido; o mês atual leva o "hoje"', () => {
    render(
      <PlanVsActualBars months={MONTHS} current="2026-12" format={formatCents} label="o gráfico" />,
    );
    const items = within(screen.getByRole('list', { name: 'o gráfico' })).getAllByRole('listitem');
    expect(items[1]).toHaveAccessibleName('dez: previsto R$ 200,00, recebido R$ 50,00');
    // O mês que vem ainda não tem recebido.
    expect(items[2]).toHaveAccessibleName('jan/27: previsto R$ 200,00');
    expect(within(items[1]!).getByText('hoje')).toBeInTheDocument();
  });

  it('o detalhe mostra o previsto, o recebido, o que falta e as linhas a mais', () => {
    render(
      <PlanVsActualBars months={MONTHS} current="2026-12" format={formatCents} label="o gráfico" />,
    );
    fireEvent.pointerEnter(
      within(screen.getByRole('list', { name: 'o gráfico' })).getAllByRole('listitem')[1]!,
    );
    const tooltip = screen.getByRole('status');
    expect(tooltip).toHaveTextContent('R$ 200,00previsto');
    expect(tooltip).toHaveTextContent('R$ 50,00recebido');
    expect(tooltip).toHaveTextContent('R$ 150,00falta');
    expect(tooltip).toHaveTextContent('R$ 10,00de lucro');
  });

  it('com os valores ocultos, nenhum valor aparece', () => {
    const { container } = render(
      <PlanVsActualBars
        months={MONTHS}
        current="2026-12"
        format={() => HIDDEN_MONEY}
        label="o gráfico"
      />,
    );
    fireEvent.pointerEnter(
      within(screen.getByRole('list', { name: 'o gráfico' })).getAllByRole('listitem')[1]!,
    );
    expect(container).not.toHaveTextContent(/R\$\s\d/);
    const labels = within(screen.getByRole('list', { name: 'o gráfico' }))
      .getAllByRole('listitem')
      .map((li) => li.getAttribute('aria-label'));
    expect(labels.join(' ')).not.toMatch(/R\$\s\d/);
  });
});
