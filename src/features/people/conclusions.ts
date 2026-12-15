import { formatPercent, plural } from '@shared/lib/format';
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
