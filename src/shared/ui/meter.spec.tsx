import { render, screen } from '@testing-library/react';
import { Meter } from './meter';

describe('Meter', () => {
  it('diz quanto do total já foi, em %, sem levar o valor para os atributos', () => {
    render(<Meter value={12345} max={50000} label="recebido" />);
    const meter = screen.getByRole('meter', { name: 'recebido' });
    expect(meter).toHaveAttribute('aria-valuenow', '25');
    expect(meter).toHaveAttribute('aria-valuetext', '25%');
    expect(meter.outerHTML).not.toContain('12345');
  });

  it('com limiares, muda de tom conforme enche', () => {
    const thresholds = { attention: 0.8, bad: 1 };
    const { rerender } = render(
      <Meter value={50} max={100} label="limite" thresholds={thresholds} />,
    );
    expect(screen.getByRole('meter')).toHaveAttribute('data-tone', 'neutral');
    rerender(<Meter value={85} max={100} label="limite" thresholds={thresholds} />);
    expect(screen.getByRole('meter')).toHaveAttribute('data-tone', 'attention');
    rerender(<Meter value={120} max={100} label="limite" thresholds={thresholds} />);
    expect(screen.getByRole('meter')).toHaveAttribute('data-tone', 'bad');
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '100');
  });

  it('sem total, fica vazio', () => {
    render(<Meter value={0} max={0} label="nada" />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '0');
  });
});
