import { monthSummary } from '@test/open-finance-fixtures';
import { flowConclusion } from './conclusions';
import { flowOf } from './flow';

const sum = (nodes: readonly { cents: number }[]): number =>
  nodes.reduce((total, node) => total + node.cents, 0);

describe('flowOf: para onde vai a receita', () => {
  it('as duas colunas somam igual, com a sobra fechando a direita', () => {
    const flow = flowOf(monthSummary());
    expect(sum(flow.sources)).toBe(sum(flow.targets));
    expect(flow.sources.map((n) => n.key)).toEqual(['income', 'people']);
    expect(flow.targets.map((n) => n.key)).toEqual(['bills', 'outside', 'leftover']);
  });

  it('pessoas e empréstimos contam o recebido e o que ainda falta', () => {
    const flow = flowOf(
      monthSummary({
        people: { expectedCents: 30000, receivedCents: 10000, outstandingCents: 0 },
        loans: { expectedCents: 26000, receivedCents: 13000, lentCents: 50000 },
        leftover: { realizedCents: 0, projectedCents: 589105 - 50000 + 26000 },
      }),
    );
    expect(flow.sources.find((n) => n.key === 'people')?.cents).toBe(30000);
    expect(flow.sources.find((n) => n.key === 'loans')?.cents).toBe(26000);
    expect(flow.targets.find((n) => n.key === 'lent')?.cents).toBe(50000);
    expect(sum(flow.sources)).toBe(sum(flow.targets));
  });

  it('com sobra negativa, o que faltou entra à esquerda e a sobra some', () => {
    const base = monthSummary();
    const flow = flowOf(
      monthSummary({
        income: { ...base.income, receivedCents: 100000 },
        leftover: { realizedCents: -100, projectedCents: 100000 + 30000 - 201240 - 52000 },
      }),
    );
    expect(flow.sources.at(-1)).toMatchObject({ key: 'missing', tone: 'bad' });
    expect(flow.targets.some((n) => n.key === 'leftover')).toBe(false);
    expect(sum(flow.sources)).toBe(sum(flow.targets));
  });

  it('itens com valor zero não aparecem', () => {
    const flow = flowOf(monthSummary());
    expect(flow.sources.some((n) => n.key === 'loans')).toBe(false);
    expect(flow.targets.some((n) => n.key === 'lent')).toBe(false);
  });

  it('a frase diz qual destino leva mais do que entra', () => {
    expect(flowConclusion(flowOf(monthSummary()))).toBe('70% do que entra vai para a sobra');
    expect(flowConclusion({ sources: [], targets: [] })).toBeUndefined();
  });
});
