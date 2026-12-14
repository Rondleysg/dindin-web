import { render, screen } from '@testing-library/react';
import { type Status, StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it.each<[Status, string]>([
    ['good', 'em dia'],
    ['bad', 'atrasado'],
    ['attention', 'vence em 2 dias'],
    ['projected', 'previsto'],
  ])('mostra o ícone e o texto do status %s', (status, text) => {
    render(<StatusBadge status={status}>{text}</StatusBadge>);
    const badge = screen.getByText(text);
    expect(badge).toHaveAttribute('data-status', status);
    expect(badge.querySelector('svg')).toBeInTheDocument();
  });

  it('sem julgamento, mostra só o texto', () => {
    render(<StatusBadge status="neutral">manual</StatusBadge>);
    const badge = screen.getByText('manual');
    expect(badge).toHaveAttribute('data-status', 'neutral');
    expect(badge.querySelector('svg')).not.toBeInTheDocument();
  });
});
