import { balance, person } from '@test/open-finance-fixtures';
import { balanceHistory } from './balance-history';
import { historyAxis, historyConclusion } from './conclusions';
import { type IPersonDetail, type IScheduleEntry } from './people-api';

const TODAY = '2026-12-15';
const money = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;

function entry(dueDate: string, amountCents: number, description = 'MERCADO'): IScheduleEntry {
  return {
    scope: 'MOVEMENT',
    key: `${description}-${dueDate}`,
    accountId: 'acc',
    description,
    dueDate,
    amountCents,
    installment: null,
    projected: false,
    movementId: null,
  };
}

function detail(overrides: Partial<IPersonDetail> & { opening?: number } = {}): IPersonDetail {
  const { opening = 0, ...rest } = overrides;
  return {
    person: person({ balance: balance({ openingCents: opening }) }),
    startDate: null,
    schedule: [],
    repayments: [],
    ...rest,
  };
}

describe('balanceHistory', () => {
  it('começa no saldo inicial, sobe quando vence, desce quando paga e para hoje', () => {
    const history = balanceHistory(
      detail({
        opening: 1_000,
        startDate: '2026-10-01',
        schedule: [entry('2026-10-10', 5_000), entry('2026-11-05', 3_000, 'FARMACIA')],
        repayments: [
          { movementId: 'm1', date: '2026-10-20', amountCents: 6_000, description: 'PIX ANA' },
        ],
      }),
      TODAY,
    );

    expect(history.points).toEqual([
      { date: '2026-10-01', cents: 1_000 },
      { date: '2026-10-10', cents: 6_000 },
      { date: '2026-10-20', cents: 0 },
      { date: '2026-11-05', cents: 3_000 },
      { date: TODAY, cents: 3_000 },
    ]);
    expect(history.nowCents).toBe(3_000);
    // Voltou a zero em 20/10: deve desde a parte de novembro.
    expect(history.owingSince).toBe('2026-11-05');
    expect(history.marks).toContainEqual({
      date: '2026-10-20',
      kind: 'out',
      label: 'pagou: PIX ANA',
      cents: 6_000,
    });
    expect(historyConclusion('Ana', history, TODAY, money)).toBe('Ana te deve R$ 30.00 desde nov');
  });

  it('sem data de início, começa no dia antes do primeiro evento; o mesmo dia vira um ponto', () => {
    const history = balanceHistory(
      detail({
        schedule: [entry('2026-12-01', 2_000), entry('2026-12-01', -500, 'ESTORNO LOJA')],
        repayments: [
          { movementId: 'm1', date: '2026-12-01', amountCents: 1_500, description: 'PIX' },
        ],
      }),
      TODAY,
    );

    expect(history.points).toEqual([
      { date: '2026-11-30', cents: 0 },
      { date: '2026-12-01', cents: 0 },
      { date: TODAY, cents: 0 },
    ]);
    expect(history.marks.map((mark) => [mark.kind, mark.label])).toEqual([
      ['in', 'venceu: MERCADO'],
      ['out', 'estorno: ESTORNO LOJA'],
      ['out', 'pagou: PIX'],
    ]);
    expect(history.settledSince).toBe('2026-11-30');
    expect(historyConclusion('Ana', history, TODAY, money)).toBe('em dia desde 30/11');
  });

  it('o futuro segue a partir de hoje, somado por dia, até o último vencimento', () => {
    const history = balanceHistory(
      detail({
        schedule: [
          entry('2026-12-10', 1_000),
          entry('2027-01-10', 1_000, 'TV 2/3'),
          entry('2027-02-10', 1_000, 'TV 3/3'),
        ],
      }),
      TODAY,
    );

    expect(history.nowCents).toBe(1_000);
    expect(history.projected).toEqual([
      { date: '2027-01-10', cents: 2_000 },
      { date: '2027-02-10', cents: 3_000 },
    ]);
    expect(history.aheadCents).toBe(2_000);
    expect(historyAxis(history, TODAY, money)).toBe('e vencem mais R$ 20.00 até fev/27');
  });

  it('o crédito e o eixo sem futuro', () => {
    const history = balanceHistory(
      detail({
        schedule: [entry('2026-12-01', 1_000)],
        repayments: [
          { movementId: 'm1', date: '2026-12-02', amountCents: 1_500, description: 'PIX' },
        ],
      }),
      TODAY,
    );

    expect(historyConclusion('Ana', history, TODAY, money)).toBe('Ana tem R$ 5.00 de crédito');
    expect(historyAxis(history, TODAY, money)).toBe('o saldo de cada dia, até hoje');
  });
});
