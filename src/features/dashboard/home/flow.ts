import { type IFlowNode } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';

export interface IMonthFlow {
  readonly sources: readonly IFlowNode[];
  readonly targets: readonly IFlowNode[];
}

/**
 * Para onde vai o que entra no mês, com os valores projetados. É a mesma
 * conta da sobra projetada na API, então as duas colunas somam igual: o que
 * sobra fecha a direita; o que falta, a esquerda. Zeros não aparecem.
 */
export function flowOf(summary: IDashboard): IMonthFlow {
  const { income, people, loans, bills, otherExpenses, leftover } = summary;
  const projected = leftover.projectedCents;
  const sources: IFlowNode[] = [
    {
      key: 'income',
      label: 'receita',
      cents: income.receivedCents + income.expectedCents,
      tone: 'series-1',
    },
    {
      key: 'people',
      label: 'pessoas',
      cents: people.receivedCents + Math.max(0, people.expectedCents - people.receivedCents),
      tone: 'series-4',
    },
    {
      key: 'loans',
      label: 'empréstimos',
      cents: loans.receivedCents + Math.max(0, loans.expectedCents - loans.receivedCents),
      tone: 'series-3',
    },
    { key: 'missing', label: 'faltou', cents: Math.max(0, -projected), tone: 'bad' },
  ];
  const targets: IFlowNode[] = [
    { key: 'bills', label: 'faturas', cents: bills.dueCents, tone: 'muted' },
    {
      key: 'outside',
      label: 'fora do cartão',
      cents: otherExpenses.spentCents + otherExpenses.expectedCents,
      tone: 'muted',
    },
    { key: 'lent', label: 'emprestado', cents: loans.lentCents, tone: 'series-3' },
    { key: 'leftover', label: 'sobra', cents: Math.max(0, projected), tone: 'good' },
  ];
  const present = (node: IFlowNode): boolean => node.cents > 0;
  return { sources: sources.filter(present), targets: targets.filter(present) };
}
