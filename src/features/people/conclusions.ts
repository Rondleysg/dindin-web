import {
  formatMonth,
  formatPercent,
  formatShortDate,
  formatShortMonth,
  plural,
} from '@shared/lib/format';
import { type IBalanceHistory } from './balance-history';
import { type IPerson } from './people-api';

/**
 * As frases-conclusão de pessoas. Recebem o formatador de dinheiro, que já
 * respeita o modo "ocultar valores".
 */
type Money = (cents: number) => string;

const charged = (people: readonly IPerson[]) =>
  people.filter((person) => person.month.toChargeCents > 0);

const monthNameOf = (month: string): string => formatMonth(month).split(' ')[0]!;

/** "cobrar R$ 1.234,56 de 4 pessoas em dezembro", "… de Ana …" ou "nada a cobrar em dezembro". */
export function toChargeConclusion(
  people: readonly IPerson[],
  month: string,
  money: Money,
): string {
  const list = charged(people);
  const name = monthNameOf(month);
  if (list.length === 0) return `nada a cobrar em ${name}`;
  const total = list.reduce((sum, person) => sum + person.month.toChargeCents, 0);
  const who = list.length === 1 ? list[0]!.name : `${list.length} pessoas`;
  return `cobrar ${money(total)} de ${who} em ${name}`;
}

/** "e você deve R$ 12,34 a 1 pessoa", só quando alguém tem crédito. */
export function creditLine(people: readonly IPerson[], money: Money): string | null {
  const list = people.filter((person) => person.balance.outstandingCents < 0);
  if (list.length === 0) return null;
  const total = list.reduce((sum, person) => sum - person.balance.outstandingCents, 0);
  return `e você deve ${money(total)} a ${plural(list.length, 'pessoa', 'pessoas')}`;
}

/** "Ana tem a maior parte: 45% do mês". Com menos de duas para cobrar, nada. */
export function rankingConclusion(people: readonly IPerson[]): string | undefined {
  const list = charged(people).sort((a, b) => b.month.toChargeCents - a.month.toChargeCents);
  if (list.length < 2) return undefined;
  const total = list.reduce((sum, person) => sum + person.month.toChargeCents, 0);
  const share = Math.round((list[0]!.month.toChargeCents / total) * 100);
  return `${list[0]!.name} tem a maior parte: ${formatPercent(share)} do mês`;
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

/** O título da cobrança do mês: quanto cobrar, com o atraso à frente. */
export function chargeConclusion(person: IPerson, money: Money): string {
  const { month } = person;
  const name = monthNameOf(month.month);
  if (month.toChargeCents <= 0) return `nada a cobrar em ${name}`;
  if (month.overdueCents > 0 && month.dueCents === 0) {
    return `${money(month.overdueCents)} já venceu`;
  }
  return `cobrar ${money(month.toChargeCents)} em ${name}`;
}
