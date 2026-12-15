import { act, render, screen } from '@testing-library/react';
import { renderHook } from '@testing-library/react';
import { useHideValues } from './hide-values';
import { Money } from './money';

function hideValues(): void {
  const { result } = renderHook(() => useHideValues());
  act(() => result.current.toggle());
}

describe('Money', () => {
  it('mostra o valor em reais', () => {
    render(<Money cents={123456} />);
    expect(screen.getByText('R$ 1.234,56')).toBeInTheDocument();
  });

  it('com sinal, mostra + e −', () => {
    render(
      <>
        <Money cents={1000} signed />
        <Money cents={-1000} signed />
      </>,
    );
    expect(screen.getByText('+ R$ 10,00')).toBeInTheDocument();
    expect(screen.getByText('− R$ 10,00')).toBeInTheDocument();
  });

  it('compacto, abrevia e deixa o valor cheio no title', () => {
    render(<Money cents={123456} compact />);
    expect(screen.getByText('R$ 1,2 mil')).toHaveAttribute('title', 'R$ 1.234,56');
  });

  it('com significado, ganha a cor e a seta', () => {
    render(<Money cents={500} meaning="bad" />);
    const money = screen.getByText('R$ 5,00').parentElement!;
    expect(money).toHaveClass('text-bad');
    expect(money.querySelector('svg')).toBeInTheDocument();
  });

  it('com os valores ocultos, troca o valor por R$ •••• e não deixa o cheio no title', () => {
    hideValues();
    const { container } = render(
      <>
        <Money cents={123456} size="hero" />
        <Money cents={123456} compact />
      </>,
    );
    expect(container).toHaveTextContent(/^R\$\s••••R\$\s••••$/);
    expect(container).not.toHaveTextContent(/1\.234|1,2 mil/);
    expect(screen.getByText('R$ ••••')).not.toHaveAttribute('title');
  });

  it('no herói, o R$ e os centavos ficam menores, e o texto continua inteiro', () => {
    const { container } = render(<Money cents={-123456} size="hero" signed animate={false} />);
    expect(container).toHaveTextContent('− R$ 1.234,56');
    expect(screen.getByText('1.234')).toBeInTheDocument();
    expect(screen.getByText(',56')).toHaveClass('text-[0.6em]');
    expect(screen.getByText(/R\$/)).toHaveClass('text-[0.6em]');
  });
});
