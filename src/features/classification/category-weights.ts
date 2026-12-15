import { type IDashboard } from '@features/dashboard/dashboard-api';
import { type ICategory } from './classification-api';

export interface ICategoryWeight {
  /** `null` é o gasto sem categoria. */
  readonly category: ICategory | null;
  readonly cents: number;
  /** A parte no gasto do mês, de 0 a 1. */
  readonly share: number;
}

export interface ICategoryWeights {
  /** As ativas com gasto, da maior para a menor, o "sem categoria" no fim delas, e depois as sem gasto, por nome. */
  readonly rows: readonly ICategoryWeight[];
  readonly totalCents: number;
}

/**
 * O peso de cada categoria ativa de um tipo no gasto do mês, pelo bloco
 * `categories` do resumo. Sem o resumo, todas ficam com zero, por nome.
 */
export function categoryWeights(
  categories: readonly ICategory[],
  summary: IDashboard['categories'] | undefined,
): ICategoryWeights {
  const totalCents = summary?.totalCents ?? 0;
  const centsOf = new Map(summary?.items.map((item) => [item.categoryId, item.cents]) ?? []);
  const shareOf = (cents: number) => (totalCents > 0 ? cents / totalCents : 0);
  const active = categories.map((category) => {
    const cents = centsOf.get(category.id) ?? 0;
    return { category, cents, share: shareOf(cents) };
  });
  const spent = active
    .filter((row) => row.cents > 0)
    .sort((a, b) => b.cents - a.cents || a.category.name.localeCompare(b.category.name));
  const idle = active
    .filter((row) => row.cents <= 0)
    .sort((a, b) => a.category.name.localeCompare(b.category.name));
  const uncategorized = centsOf.get(null) ?? 0;
  return {
    rows: [
      ...spent,
      ...(uncategorized > 0
        ? [{ category: null, cents: uncategorized, share: shareOf(uncategorized) }]
        : []),
      ...idle,
    ],
    totalCents,
  };
}

/** "30%", "<1%" para o que é quase nada, "0%" para nada. */
export function formatShare(share: number): string {
  if (share <= 0) return '0%';
  if (share < 0.005) return '<1%';
  return `${Math.round(share * 100)}%`;
}

/**
 * A frase do painel de gastos: "Alimentação é 30% do seu gasto", "mais da
 * metade do gasto está sem categoria" ou "nenhum gasto este mês".
 */
export function weightsConclusion(weights: ICategoryWeights): string {
  if (weights.totalCents <= 0) return 'nenhum gasto este mês';
  const uncategorized = weights.rows.find((row) => row.category === null);
  if (uncategorized && uncategorized.share > 0.5)
    return 'mais da metade do gasto está sem categoria';
  const top = weights.rows.find((row) => row.category !== null && row.cents > 0);
  if (!top || (uncategorized && uncategorized.cents > top.cents)) {
    return `o maior pedaço do gasto está sem categoria, ${formatShare(uncategorized!.share)}`;
  }
  return `${top.category!.name} é ${formatShare(top.share)} do seu gasto`;
}
