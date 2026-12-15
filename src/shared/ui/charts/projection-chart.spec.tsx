import { fireEvent, render, screen } from '@testing-library/react';
import { formatCents, HIDDEN_MONEY } from '@shared/lib/format';
import { ProjectionChart, type IProjectionMark, type IProjectionPoint } from './projection-chart';

const POINTS: IProjectionPoint[] = [
  { date: '2026-12-01', cents: 100_000 },
  { date: '2026-12-05', cents: 150_000 },
  { date: '2026-12-09', cents: 150_500 },
];
const MARKS: IProjectionMark[] = [
  { date: '2026-12-03', kind: 'in', label: 'aplicou em CDB Azul', cents: 50_000 },
  // Fora do período das fotos: não aparece.
  { date: '2026-11-20', kind: 'out', label: 'resgatou de CDB Verde', cents: 9_999 },
];

function renderChart(format = formatCents) {
  render(
    <ProjectionChart
      points={POINTS}
      marks={MARKS}
      today="2026-12-09"
      format={format}
      axisFormat={format}
      label="o saldo"
    />,
  );
  return screen.getByRole('img', { name: 'o saldo' });
}

describe('ProjectionChart', () => {
  it('desenha uma marca por dia com aplicação ou resgate, só dentro do período', () => {
    const chart = renderChart();
    const marks = chart.querySelectorAll('[data-mark]');
    expect(marks).toHaveLength(1);
    expect(marks[0]).toHaveAttribute('data-mark', 'in');
  });

  it('as setas andam pelos dias com foto ou marca e mostram o que aconteceu', () => {
    const chart = renderChart();
    // Sem nada escolhido, a seta parte do último dia.
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(screen.getByRole('status')).toHaveTextContent(/^05\/12R\$\s1\.500,00saldo$/);
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(screen.getByRole('status')).toHaveTextContent(
      /^03\/12\+ R\$\s500,00aplicou em CDB Azul$/,
    );
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    fireEvent.keyDown(chart, { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent(/^hoje/);
  });

  it('com uma foto só, não desenha nada', () => {
    render(
      <ProjectionChart
        points={[POINTS[0]!]}
        today="2026-12-09"
        format={formatCents}
        axisFormat={formatCents}
        label="o saldo"
      />,
    );
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('com os valores ocultos, nenhum valor aparece, nem no eixo', () => {
    const chart = renderChart(() => HIDDEN_MONEY);
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    fireEvent.keyDown(chart, { key: 'ArrowLeft' });
    expect(document.body).not.toHaveTextContent(/R\$\s\d/);
  });
});
