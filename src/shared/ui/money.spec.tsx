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
    const money = screen.getByText('R$ 5,00');
    expect(money).toHaveClass('text-bad');
    expect(money.querySelector('svg')).toBeInTheDocument();
  });

  it('com os valores ocultos, troca o valor por R$ •••• e não deixa o cheio no title', () => {
    hideValues();
    render(
      <>
        <Money cents={123456} size="hero" />
        <Money cents={123456} compact />
      </>,
    );
    expect(screen.getAllByText('R$ ••••')).toHaveLength(2);
    expect(screen.queryByText(/1\.234|1,2 mil/)).not.toBeInTheDocument();
    expect(screen.getAllByText('R$ ••••')[1]).not.toHaveAttribute('title');
  });
});
