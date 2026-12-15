import { occurrence, recurrence } from '@test/open-finance-fixtures';
import { amountHistoryOf, isEnded, lastRise } from './recurrence-history';

const gym = recurrence({
  amountCents: 10000,
  tolerancePercent: 10,
  occurrences: [
    occurrence({ month: '2026-12', status: 'EXPECTED', late: true, expectedDate: '2026-12-06' }),
    occurrence({ month: '2026-10', status: 'MISSED' }),
    occurrence({ month: '2026-11', status: 'SEEN', amountCents: 11500, date: '2026-11-06' }),
    occurrence({ month: '2026-09', status: 'SEEN', amountCents: 10900, date: '2026-09-06' }),
  ],
});

describe('recurrence-history', () => {
  it('as barras vão do mês mais antigo ao mais novo, com a situação de cada um', () => {
    const months = amountHistoryOf(gym, '2026');

    expect(months.map((month) => [month.name, month.status, month.high])).toEqual([
      ['set', 'done', false],
      ['out', 'missed', false],
      ['nov', 'done', true],
      ['dez', 'late', false],
    ]);
  });

  it('subiu: só a última cobrança que veio conta, e só no gasto', () => {
    expect(lastRise(gym)).toEqual({ cents: 11500, month: '2026-11' });

    const back = recurrence({
      ...gym,
      occurrences: [
        ...gym.occurrences,
        occurrence({ month: '2027-01', status: 'SEEN', amountCents: 10000, date: '2027-01-06' }),
      ],
    });
    expect(lastRise(back)).toBeNull();
    expect(lastRise({ ...gym, kind: 'INCOME' })).toBeNull();
  });

  it('encerrada é a que terminou antes deste mês', () => {
    expect(isEnded(recurrence({ endMonth: '2026-11' }), '2026-12')).toBe(true);
    expect(isEnded(recurrence({ endMonth: '2026-12' }), '2026-12')).toBe(false);
    expect(isEnded(recurrence({ endMonth: null }), '2026-12')).toBe(false);
  });
});
