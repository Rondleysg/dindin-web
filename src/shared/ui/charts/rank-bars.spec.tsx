import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { formatCents } from '@shared/lib/format';
import { RankBars } from './rank-bars';

describe('RankBars', () => {
  it('ordena do maior para o menor, escreve o valor e mostra a etiqueta', () => {
    render(
      <RankBars
        label="ranking"
        format={formatCents}
        items={[
          { key: 'a', label: 'Ana', cents: 1_000 },
          {
            key: 'b',
            label: 'Bia',
            cents: 5_000,
            hint: '2 ativos',
            status: { status: 'bad', text: 'R$ 10,00 atrasado' },
          },
          { key: 'c', label: 'Caio', cents: 0 },
        ]}
      />,
    );
    const rows = within(screen.getByRole('list', { name: 'ranking' })).getAllByRole('listitem');
    expect(rows.map((row) => within(row).getAllByText(/^(Ana|Bia|Caio)$/)[0]!.textContent)).toEqual(
      ['Bia', 'Ana', 'Caio'],
    );
    expect(rows[0]).toHaveTextContent('R$ 50,00');
    expect(rows[0]).toHaveTextContent('2 ativos');
    expect(
      within(rows[0]!).getByText('R$ 10,00 atrasado').closest('[data-status]'),
    ).toHaveAttribute('data-status', 'bad');
  });

  it('o nome vira link, e o valor trocado vai para o fim sem barra', () => {
    render(
      <MemoryRouter>
        <RankBars
          label="ranking"
          format={formatCents}
          items={[
            { key: 'a', label: 'Ana', cents: 0, value: 'em dia' },
            { key: 'b', label: 'Bia', cents: 9_000, value: 'crédito de R$ 90,00' },
            { key: 'c', label: 'Caio', cents: 1_000, to: '/pessoas/c' },
          ]}
        />
      </MemoryRouter>,
    );
    const rows = within(screen.getByRole('list', { name: 'ranking' })).getAllByRole('listitem');

    expect(rows.map((row) => row.textContent)).toEqual([
      'CaioR$ 10,00',
      'Anaem dia',
      'Biacrédito de R$ 90,00',
    ]);
    expect(within(rows[0]!).getByRole('link', { name: 'Caio' })).toHaveAttribute(
      'href',
      '/pessoas/c',
    );
    // Só a Caio tem barra: o crédito da Bia não vira a maior barra.
    expect(rows[2]!.querySelector('[aria-hidden]')).toBeNull();
  });
});
