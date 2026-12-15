import { CATEGORIES, FOOD, MARKET } from '@test/open-finance-fixtures';
import { categoryWeights, formatShare, weightsConclusion } from './category-weights';

const expenses = CATEGORIES.filter((category) => category.kind === 'EXPENSE');
const summary = (items: { categoryId: string | null; cents: number }[]) => ({
  items: items.map((item) => ({ ...item, name: '', color: null })),
  totalCents: items.reduce((sum, item) => sum + item.cents, 0),
  axis: 'MOVEMENT_DATE' as const,
});

describe('categoryWeights', () => {
  it('da maior para a menor, o "sem categoria" no fim das que gastaram, as sem gasto por nome', () => {
    const weights = categoryWeights(
      expenses,
      summary([
        { categoryId: MARKET.id, cents: 1000 },
        { categoryId: null, cents: 500 },
        { categoryId: FOOD.id, cents: 3500 },
      ]),
    );

    expect(weights.rows.map((row) => [row.category?.name ?? null, row.share])).toEqual([
      ['Alimentação', 0.7],
      ['Mercado', 0.2],
      [null, 0.1],
    ]);
    expect(weightsConclusion(weights)).toBe('Alimentação é 70% do seu gasto');
  });

  it('sem resumo, todas zeradas e por nome; sem gasto, a frase diz', () => {
    const weights = categoryWeights([MARKET, FOOD], undefined);
    expect(weights.rows.map((row) => row.category?.name)).toEqual(['Alimentação', 'Mercado']);
    expect(weightsConclusion(weights)).toBe('nenhum gasto este mês');
  });

  it('o sem categoria pesado vira a frase', () => {
    expect(
      weightsConclusion(
        categoryWeights(
          expenses,
          summary([
            { categoryId: null, cents: 600 },
            { categoryId: FOOD.id, cents: 400 },
          ]),
        ),
      ),
    ).toBe('mais da metade do gasto está sem categoria');
    expect(
      weightsConclusion(
        categoryWeights(
          expenses,
          summary([
            { categoryId: null, cents: 450 },
            { categoryId: FOOD.id, cents: 300 },
            { categoryId: MARKET.id, cents: 250 },
          ]),
        ),
      ),
    ).toBe('o maior pedaço do gasto está sem categoria, 45%');
  });

  it('formata a parte', () => {
    expect([formatShare(0), formatShare(0.004), formatShare(0.296)]).toEqual(['0%', '<1%', '30%']);
  });
});
