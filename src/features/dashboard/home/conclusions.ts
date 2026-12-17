import { type IDashboard, type INextMonth, type ISummaryBill } from '../dashboard-api';
import { type IMonthFlow } from './flow';

/**
 * As frases-conclusão dos cards do início: o que o número quer dizer, em vez
 * do nome do card. Recebem o formatador de dinheiro, que já respeita o modo
 * "ocultar valores". `undefined` quando não há o que concluir: o card fica
 * só com o nome.
 */
type Money = (cents: number) => string;

/** A sobra: o mês atual fala do que vai sobrar; um mês que já acabou, do que sobrou. */
export function leftoverConclusion(
  leftover: IDashboard['leftover'],
  month: string,
  currentMonth: string,
  money: Money,
): string {
  if (month < currentMonth) {
    const { realizedCents } = leftover;
    return realizedCents >= 0
      ? `sobraram ${money(realizedCents)}`
      : `faltaram ${money(-realizedCents)}`;
  }
  const { projectedCents } = leftover;
  return projectedCents >= 0
    ? `sobram ${money(projectedCents)} até o fim do mês`
    : `faltam ${money(-projectedCents)} para fechar o mês`;
}

export function cashConclusion(cash: IDashboard['cash']): string | undefined {
  if (cash.inCents === 0 && cash.outCents === 0) return undefined;
  if (cash.balanceCents > 0) return 'entrou mais do que saiu';
  if (cash.balanceCents < 0) return 'saiu mais do que entrou';
  return 'entrou o mesmo que saiu';
}

export function wealthConclusion(wealth: IDashboard['wealth'], money: Money): string {
  return wealth.netCents >= 0
    ? `você tem ${money(wealth.netCents)} hoje`
    : `as dívidas passam o que você tem em ${money(-wealth.netCents)}`;
}

/** A categoria que mais pesa no gasto do mês, sem contar o gasto sem categoria. */
export function categoriesConclusion(categories: IDashboard['categories']): string | undefined {
  if (categories.totalCents <= 0) return undefined;
  const top = categories.items.find((item) => item.categoryId !== null);
  if (!top) return undefined;
  const share = Math.round((top.cents / categories.totalCents) * 100);
  return `${top.name.toLowerCase()} é ${share}% do seu gasto`;
}

function isPaid(bill: ISummaryBill): boolean {
  return (bill.paidCents ?? 0) >= bill.totalCents;
}

export function billsConclusion(bills: IDashboard['bills'], money: Money): string | undefined {
  if (bills.items.length === 0) return undefined;
  const open = bills.items.filter((bill) => !isPaid(bill)).length;
  if (bills.remainingCents <= 0 || open === 0) return 'faturas do mês pagas';
  return `falta${open === 1 ? '' : 'm'} ${money(bills.remainingCents)} de ${open} fatura${open === 1 ? '' : 's'}`;
}

export function upcomingConclusion(
  upcoming: IDashboard['upcoming'],
  money: Money,
): string | undefined {
  const { inCents, outCents } = upcoming;
  if (inCents > 0 && outCents > 0) return `entram ${money(inCents)} e saem ${money(outCents)}`;
  if (inCents > 0) return `entram ${money(inCents)}`;
  if (outCents > 0) return `saem ${money(outCents)}`;
  return undefined;
}

export function trendConclusion(trend: IDashboard['trend']): string | undefined {
  if (trend.length < 2) return undefined;
  const positive = trend.filter((month) => month.leftoverCents > 0).length;
  if (positive === trend.length) return `sobrou em todos os últimos ${trend.length} meses`;
  if (positive === 0) return `faltou em todos os últimos ${trend.length} meses`;
  return `sobrou em ${positive} dos últimos ${trend.length} meses`;
}

/** Como cada destino do fluxo entra na frase. */
const FLOW_TARGETS: Record<string, string> = {
  bills: 'as faturas',
  outside: 'os gastos fora do cartão',
  lent: 'empréstimos',
  leftover: 'a sobra',
};

/** O destino que mais leva do que entra no mês. */
export function flowConclusion(flow: IMonthFlow): string | undefined {
  const total = flow.targets.reduce((sum, node) => sum + node.cents, 0);
  const top = [...flow.targets].sort((a, b) => b.cents - a.cents)[0];
  if (!top || total <= 0) return undefined;
  const share = Math.round((top.cents / total) * 100);
  return `${share}% do que entra vai para ${FLOW_TARGETS[top.key] ?? top.label}`;
}

/** O mês que vem: quanto fica livre, ou quanto falta, depois do já comprometido. */
export function nextMonthConclusion(next: INextMonth, money: Money): string {
  if (next.freeCents < 0) return `faltam ${money(-next.freeCents)} para fechar o mês`;
  return `${money(next.freeCents)} livres depois do já comprometido`;
}
