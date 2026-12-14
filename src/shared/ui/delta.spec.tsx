import { render, screen } from '@testing-library/react';
import { Delta } from './delta';

describe('Delta', () => {
  it.each([
    ['higherIsBad', 112, 100, '12% a mais que nov', 'bad'],
    ['higherIsBad', 88, 100, '12% a menos que nov', 'good'],
    ['higherIsGood', 112, 100, '12% a mais que nov', 'good'],
    ['higherIsGood', 88, 100, '12% a menos que nov', 'bad'],
  ] as const)('%s, %d contra %d: %s, %s', (meaning, now, before, text, tone) => {
    render(<Delta now={now} before={before} meaning={meaning} against="nov" />);
    const delta = screen.getByText(text).parentElement!;
    expect(delta).toHaveAttribute('data-meaning', tone);
    expect(delta).toHaveClass(tone === 'good' ? 'text-good' : 'text-bad');
    expect(delta.querySelector('svg')).toBeInTheDocument();
  });

  it('igual, fica neutro', () => {
    render(<Delta now={100} before={100} meaning="higherIsBad" against="nov" />);
    expect(screen.getByText('igual a nov')).toHaveClass('text-ink-muted');
  });

  it('sem base para comparar, não mostra nada', () => {
    const { container } = render(
      <Delta now={100} before={0} meaning="higherIsBad" against="nov" />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('em dinheiro, mostra a diferença em reais', () => {
    render(<Delta now={15000} before={10000} meaning="higherIsBad" against="nov" mode="money" />);
    expect(screen.getByText('R$ 50,00')).toBeInTheDocument();
    expect(screen.getByText(/a mais que nov/)).toBeInTheDocument();
  });
});
