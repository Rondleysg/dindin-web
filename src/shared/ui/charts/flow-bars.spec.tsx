import { fireEvent, render, screen } from '@testing-library/react';
import { formatCents, HIDDEN_MONEY } from '@shared/lib/format';
import { FlowBars, type IFlowNode } from './flow-bars';

const SOURCES: IFlowNode[] = [{ key: 'income', label: 'receita', cents: 100000, tone: 'series-1' }];
const TARGETS: IFlowNode[] = [
  { key: 'bills', label: 'faturas', cents: 60000, tone: 'muted' },
  { key: 'leftover', label: 'sobra', cents: 40000, tone: 'good' },
];

describe('FlowBars', () => {
  it('escreve o nome e o valor de cada bloco, e liga cada fonte a cada destino', () => {
    const { container } = render(
      <FlowBars sources={SOURCES} targets={TARGETS} format={formatCents} label="o fluxo" />,
    );
    expect(screen.getByRole('img', { name: 'o fluxo' })).toBeInTheDocument();
    expect(screen.getAllByText('faturas')[0]).toBeInTheDocument();
    expect(screen.getAllByText('R$ 600,00')[0]).toBeInTheDocument();
    expect(container.querySelectorAll('path[data-link]')).toHaveLength(2);
  });

  it('ao passar numa faixa, o detalhe diz de onde vem, para onde vai e quanto', () => {
    const { container } = render(
      <FlowBars sources={SOURCES} targets={TARGETS} format={formatCents} label="o fluxo" />,
    );
    fireEvent.pointerEnter(container.querySelector('path[data-link="income>leftover"]')!);
    const tooltip = screen.getByRole('status');
    expect(tooltip).toHaveTextContent('receita → sobra');
    expect(tooltip).toHaveTextContent('R$ 400,00');
  });

  it('com os valores ocultos, o desenho fica e os valores somem', () => {
    const { container } = render(
      <FlowBars sources={SOURCES} targets={TARGETS} format={() => HIDDEN_MONEY} label="o fluxo" />,
    );
    expect(container).not.toHaveTextContent(/R\$\s\d/);
    expect(container.querySelectorAll('path[data-link]')).toHaveLength(2);
  });

  it('sem nada para mostrar, não desenha nada', () => {
    const { container } = render(
      <FlowBars sources={[]} targets={TARGETS} format={formatCents} label="o fluxo" />,
    );
    expect(container).toBeEmptyDOMElement();
  });
});
