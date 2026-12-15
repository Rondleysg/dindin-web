import { formatCents } from '@shared/lib/format';
import { monthSummary } from '@test/open-finance-fixtures';
import {
  billsConclusion,
  cashConclusion,
  categoriesConclusion,
  leftoverConclusion,
  trendConclusion,
  upcomingConclusion,
  wealthConclusion,
} from './conclusions';

const money = (cents: number): string => formatCents(cents);

describe('frases-conclusão do início', () => {
  it('sobra: o mês atual fala do que vai sobrar ou faltar', () => {
    expect(
      leftoverConclusion(
        { realizedCents: 100, projectedCents: 123456 },
        '2026-12',
        '2026-12',
        money,
      ),
    ).toBe('sobram R$ 1.234,56 até o fim do mês');
    expect(
      leftoverConclusion(
        { realizedCents: 100, projectedCents: -5000 },
        '2026-12',
        '2026-12',
        money,
      ),
    ).toBe('faltam R$ 50,00 para fechar o mês');
  });

  it('sobra: um mês que já acabou fala do que sobrou ou faltou', () => {
    expect(
      leftoverConclusion({ realizedCents: 2000, projectedCents: 0 }, '2026-11', '2026-12', money),
    ).toBe('sobraram R$ 20,00');
    expect(
      leftoverConclusion({ realizedCents: -2000, projectedCents: 0 }, '2026-11', '2026-12', money),
    ).toBe('faltaram R$ 20,00');
  });

  it('saldo do mês', () => {
    const cash = {
      inCents: 10,
      outCents: 5,
      balanceCents: 5,
      ownTransfersCents: 0,
      axis: 'CASH_DATE' as const,
    };
    expect(cashConclusion(cash)).toBe('entrou mais do que saiu');
    expect(cashConclusion({ ...cash, balanceCents: -5 })).toBe('saiu mais do que entrou');
    expect(cashConclusion({ ...cash, inCents: 0, outCents: 0, balanceCents: 0 })).toBeUndefined();
  });

  it('patrimônio', () => {
    const wealth = monthSummary().wealth;
    expect(wealthConclusion({ ...wealth, netCents: 123456 }, money)).toBe(
      'você tem R$ 1.234,56 hoje',
    );
    expect(wealthConclusion({ ...wealth, netCents: -1000 }, money)).toBe(
      'as dívidas passam o que você tem em R$ 10,00',
    );
  });

  it('categorias: a maior, sem contar o gasto sem categoria', () => {
    expect(
      categoriesConclusion({
        items: [
          { categoryId: null, name: 'sem categoria', color: null, cents: 5000 },
          { categoryId: 'food', name: 'Alimentação', color: null, cents: 3000 },
        ],
        totalCents: 10000,
        axis: 'MOVEMENT_DATE',
      }),
    ).toBe('alimentação é 30% do seu gasto');
    expect(
      categoriesConclusion({ items: [], totalCents: 0, axis: 'MOVEMENT_DATE' }),
    ).toBeUndefined();
  });

  it('faturas: quanto falta e de quantas, ou tudo pago', () => {
    const base = monthSummary().bills;
    const bill = base.items[0]!;
    const open = { ...bill, totalCents: 10000, paidCents: 0 };
    const paid = { ...bill, cardId: 'b', totalCents: 5000, paidCents: 5000 };
    expect(billsConclusion({ ...base, items: [open, paid], remainingCents: 10000 }, money)).toBe(
      'falta R$ 100,00 de 1 fatura',
    );
    expect(
      billsConclusion(
        { ...base, items: [open, { ...open, cardId: 'c' }], remainingCents: 20000 },
        money,
      ),
    ).toBe('faltam R$ 200,00 de 2 faturas');
    expect(billsConclusion({ ...base, items: [paid], remainingCents: 0 }, money)).toBe(
      'faturas do mês pagas',
    );
    expect(billsConclusion({ ...base, items: [] }, money)).toBeUndefined();
  });

  it('próximos 7 dias', () => {
    const upcoming = monthSummary().upcoming;
    expect(upcomingConclusion({ ...upcoming, inCents: 1000, outCents: 500 }, money)).toBe(
      'entram R$ 10,00 e saem R$ 5,00',
    );
    expect(upcomingConclusion({ ...upcoming, inCents: 0, outCents: 500 }, money)).toBe(
      'saem R$ 5,00',
    );
    expect(upcomingConclusion({ ...upcoming, inCents: 0, outCents: 0 }, money)).toBeUndefined();
  });

  it('últimos meses: em quantos sobrou', () => {
    const month = monthSummary().trend[0]!;
    expect(
      trendConclusion([
        { ...month, leftoverCents: 10 },
        { ...month, leftoverCents: -10 },
        { ...month, leftoverCents: 10 },
      ]),
    ).toBe('sobrou em 2 dos últimos 3 meses');
    expect(trendConclusion([month, month])).toBe('sobrou em todos os últimos 2 meses');
    expect(trendConclusion([month])).toBeUndefined();
  });
});
