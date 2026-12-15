import { heatmapConclusion } from './conclusions';

const money = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;
const DAYS = [
  { date: '2026-12-01', inCents: 500_000, outCents: 0, count: 1 },
  { date: '2026-12-05', inCents: 0, outCents: 12_000, count: 7 },
  { date: '2026-12-09', inCents: 0, outCents: 3_000, count: 2 },
];

describe('heatmapConclusion', () => {
  it('sem dia escolhido, diz o dia mais caro', () => {
    expect(heatmapConclusion(DAYS, '2026-12', null, money)).toBe(
      'o dia mais caro foi 05/12: R$ 120.00',
    );
  });

  it('com um dia escolhido, diz o que saiu nele', () => {
    expect(heatmapConclusion(DAYS, '2026-12', '2026-12-05', money)).toBe(
      '05/12: saiu R$ 120.00 em 7 lançamentos',
    );
    expect(heatmapConclusion(DAYS, '2026-12', '2026-12-20', money)).toBe(
      '20/12: nenhum lançamento',
    );
  });

  it('sem saída no mês, diz isso', () => {
    expect(heatmapConclusion([DAYS[0]!], '2026-12', null, money)).toBe('nenhuma saída em dezembro');
  });
});
