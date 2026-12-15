import { formatCents } from '@shared/lib/format';
import { investmentOverview } from '@test/investment-fixtures';
import {
  evolutionConclusion,
  holdingsConclusion,
  monthConclusion,
  whereConclusion,
} from './conclusions';

const money = (cents: number): string => formatCents(cents);
const reserve = {
  id: 'r',
  name: null,
  accountName: 'Conta',
  institution: null,
  balanceCents: 100,
  rate: null,
  rateType: null,
};

describe('frases-conclusão dos investimentos', () => {
  it('investido agora: o total e onde está', () => {
    const overview = investmentOverview({ totalCents: 123_456 });
    expect(holdingsConclusion(overview, money)).toBe('R$ 1.234,56 em 2 investimentos');
    expect(holdingsConclusion({ ...overview, reserves: [reserve] }, money)).toBe(
      'R$ 1.234,56 em 2 investimentos e 1 caixinha',
    );
    expect(
      holdingsConclusion({ ...overview, active: [], reserves: [reserve, reserve] }, money),
    ).toBe('tudo em 2 caixinhas');
    expect(holdingsConclusion({ ...overview, totalCents: 0, active: [] }, money)).toBe(
      'nada aplicado agora',
    );
  });

  it('onde está: a maior parte, por tipo ou por banco', () => {
    const parts = [
      { name: 'Banco Azul', cents: 3_000 },
      { name: 'Banco Roxo', cents: 7_000 },
    ];
    expect(whereConclusion(parts, 'bank')).toBe('Banco Roxo guarda 70%');
    expect(
      whereConclusion(
        [
          { name: 'CDB', cents: 7_000 },
          { name: 'LCI', cents: 3_000 },
        ],
        'type',
      ),
    ).toBe('70% está em CDB');
    expect(whereConclusion([{ name: 'caixinha', cents: 1 }], 'type')).toBe('tudo em caixinha');
    expect(whereConclusion([{ name: 'Banco Azul', cents: 1 }], 'bank')).toBe(
      'tudo num banco só: Banco Azul',
    );
    expect(whereConclusion([], 'type')).toBeUndefined();
  });

  it('o mês: o que foi aplicado e resgatado', () => {
    const month = investmentOverview().month;
    expect(monthConclusion({ ...month, appliedCents: 10_000, withdrawnCents: 5_000 }, money)).toBe(
      'aplicou R$ 100,00 e resgatou R$ 50,00',
    );
    expect(monthConclusion({ ...month, appliedCents: 0, withdrawnCents: 5_000 }, money)).toBe(
      'resgatou R$ 50,00',
    );
    expect(monthConclusion({ ...month, appliedCents: 0, withdrawnCents: 0 }, money)).toBe(
      'nenhuma aplicação ou resgate',
    );
  });

  it('a evolução: quanto o saldo andou desde a primeira foto', () => {
    const at = (date: string, cents: number) => ({ date, cents });
    expect(evolutionConclusion([at('2026-12-01', 1_000), at('2026-12-08', 1_500)], money)).toBe(
      'R$ 5,00 a mais que em 01/12',
    );
    expect(evolutionConclusion([at('2026-12-01', 1_500), at('2026-12-08', 1_000)], money)).toBe(
      'R$ 5,00 a menos que em 01/12',
    );
    expect(evolutionConclusion([at('2026-12-01', 1_000), at('2026-12-08', 1_000)], money)).toBe(
      'igual a 01/12',
    );
    expect(evolutionConclusion([at('2026-12-01', 1_000)], money)).toBeUndefined();
  });
});
