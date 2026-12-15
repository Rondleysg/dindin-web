import { fireEvent, render, screen, within } from '@testing-library/react';
import { formatCents, HIDDEN_MONEY } from '@shared/lib/format';
import { InstallmentTrack, type ITrackItem } from './installment-track';

const ITEMS: ITrackItem[] = [
  { key: '1', label: '1ª', date: '2026-10-05', cents: 10_000, paidCents: 10_000, status: 'PAID' },
  { key: '2', label: '2ª', date: '2026-11-05', cents: 10_000, paidCents: 4_000, status: 'OVERDUE' },
  { key: '3', label: '3ª', date: '2026-12-20', cents: 10_000, paidCents: 0, status: 'PENDING' },
];

function renderTrack(format = formatCents) {
  render(<InstallmentTrack items={ITEMS} today="2026-12-14" format={format} label="trilha" />);
  return screen.getByRole('group', { name: 'trilha' });
}

describe('InstallmentTrack', () => {
  it('uma bolinha por parcela, com data, valor e estado no nome', () => {
    const track = renderTrack();
    const dots = within(track).getAllByRole('button');
    expect(dots).toHaveLength(3);
    expect(dots[1]).toHaveAccessibleName(/^2ª, 05\/11, R\$\s100,00, atrasada$/);
    expect(dots[2]).toHaveAttribute('data-status', 'PENDING');
  });

  it('sem nada escolhido, mostra a próxima a pagar; passar o mouse mostra a parcela', () => {
    const track = renderTrack();
    expect(screen.getByRole('status')).toHaveTextContent(/^próxima: 2ª · 05\/11/);
    expect(screen.getByRole('status')).toHaveTextContent(/pagou R\$\s40,00/);

    fireEvent.pointerEnter(within(track).getAllByRole('button')[2]!);
    expect(screen.getByRole('status')).toHaveTextContent(/^3ª · 20\/12 · R\$\s100,00 · a vencer$/);

    fireEvent.pointerLeave(track);
    expect(screen.getByRole('status')).toHaveTextContent(/^próxima: 2ª/);
  });

  it('as setas andam entre as parcelas', () => {
    const track = renderTrack();
    fireEvent.keyDown(track, { key: 'ArrowRight' });
    expect(screen.getByRole('status')).toHaveTextContent(/^3ª/);
    fireEvent.keyDown(track, { key: 'ArrowLeft' });
    fireEvent.keyDown(track, { key: 'ArrowLeft' });
    expect(screen.getByRole('status')).toHaveTextContent(/^1ª/);
  });

  it('com os valores ocultos, nenhum valor aparece', () => {
    const track = renderTrack(() => HIDDEN_MONEY);
    expect(document.body).not.toHaveTextContent(/R\$\s\d/);
    const names = within(track)
      .getAllByRole('button')
      .map((dot) => dot.getAttribute('aria-label'));
    expect(names.join(' ')).not.toMatch(/R\$\s\d/);
  });
});
