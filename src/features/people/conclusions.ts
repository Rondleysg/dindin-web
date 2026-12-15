import { formatPercent, formatShortDate, formatShortMonth, plural } from '@shared/lib/format';
import { type IBalanceHistory } from './balance-history';
import { type IPerson } from './people-api';

/**
 * As frases-conclusão de pessoas. Recebem o formatador de dinheiro, que já
 * respeita o modo "ocultar valores".
 */
type Money = (cents: number) => string;

const owing = (people: readonly IPerson[]) =>
  people.filter((person) => person.balance.outstandingCents > 0);

/** "4 pessoas te devem R$ 1.234,56", "Ana te deve R$ 600,00" ou "ninguém te deve nada". */
export function toReceiveConclusion(people: readonly IPerson[], money: Money): string {
  const list = owing(people);
  const total = list.reduce((sum, person) => sum + person.balance.outstandingCents, 0);
  if (list.length === 0) return 'ninguém te deve nada';
  if (list.length === 1) return `${list[0]!.name} te deve ${money(total)}`;
  return `${list.length} pessoas te devem ${money(total)}`;
}

/** "e você deve R$ 12,34 a 1 pessoa", só quando alguém tem crédito. */
export function creditLine(people: readonly IPerson[], money: Money): string | null {
  const list = people.filter((person) => person.balance.outstandingCents < 0);
  if (list.length === 0) return null;
  const total = list.reduce((sum, person) => sum - person.balance.outstandingCents, 0);
  return `e você deve ${money(total)} a ${plural(list.length, 'pessoa', 'pessoas')}`;
}

/** "Ana deve a maior parte: 45% do que falta". Com menos de duas devendo, nada. */
export function rankingConclusion(people: readonly IPerson[]): string | undefined {
  const list = owing(people).sort(
    (a, b) => b.balance.outstandingCents - a.balance.outstandingCents,
  );
  if (list.length < 2) return undefined;
  const total = list.reduce((sum, person) => sum + person.balance.outstandingCents, 0);
  const share = Math.round((list[0]!.balance.outstandingCents / total) * 100);
  return `${list[0]!.name} deve a maior parte: ${formatPercent(share)} do que falta`;
}

/** "Ana te deve R$ 600,00 desde out", "em dia desde 05/12" ou "Ana tem R$ 12,34 de crédito". */
export function historyConclusion(
  name: string,
  history: IBalanceHistory,
  today: string,
  money: Money,
): string {
  const { nowCents, owingSince, settledSince } = history;
  if (nowCents > 0) {
    const since = owingSince
      ? ` desde ${formatShortMonth(owingSince.slice(0, 7), today.slice(0, 4))}`
      : '';
    return `${name} te deve ${money(nowCents)}${since}`;
  }
  if (nowCents < 0) return `${name} tem ${money(-nowCents)} de crédito`;
  return settledSince ? `em dia desde ${formatShortDate(settledSince)}` : 'em dia';
}

/** "e vencem mais R$ 1.234,56 até set/27", ou o eixo de tempo quando nada vai vencer. */
export function historyAxis(history: IBalanceHistory, today: string, money: Money): string {
  if (!history.lastDue || history.aheadCents === 0) return 'o saldo de cada dia, até hoje';
  return `e vencem mais ${money(history.aheadCents)} até ${formatShortMonth(
    history.lastDue.slice(0, 7),
    today.slice(0, 4),
  )}`;
}

/** O título da cobrança: o que já venceu, ou que nada venceu ainda. */
export function chargeConclusion(person: IPerson, lateLoan: boolean, money: Money): string {
  if (person.balance.overdueCents > 0) return `${money(person.balance.overdueCents)} já venceu`;
  if (person.balance.outstandingCents > 0) return 'nada venceu ainda';
  return lateLoan ? 'a parcela do empréstimo atrasou' : 'nada a cobrar';
}
