import { formatShortDate, plural } from '@shared/lib/format';
import { type IInvestmentOverview } from './investments-api';

/**
 * As frases-conclusão da tela de investimentos: o que o número quer dizer.
 * Recebem o formatador de dinheiro, que já respeita o modo "ocultar valores".
 * `undefined` quando não há o que concluir: o card fica só com o nome.
 */
type Money = (cents: number) => string;

/** `R$ 1.234,56 em 2 investimentos e 1 caixinha`, `tudo em 2 caixinhas`. */
export function holdingsConclusion(overview: IInvestmentOverview, money: Money): string {
  const investments = overview.active.length;
  const reserves = overview.reserves.length;
  if (overview.totalCents <= 0 || investments + reserves === 0) return 'nada aplicado agora';
  if (investments === 0) return `tudo em ${plural(reserves, 'caixinha', 'caixinhas')}`;
  const parts = [plural(investments, 'investimento', 'investimentos')];
  if (reserves > 0) parts.push(plural(reserves, 'caixinha', 'caixinhas'));
  return `${money(overview.totalCents)} em ${parts.join(' e ')}`;
}

export type IWhereKind = 'type' | 'bank';

/** A maior parte: `62% está em CDB`, `Banco Roxo guarda 62%`, `tudo em caixinha`. */
export function whereConclusion(
  parts: readonly { readonly name: string; readonly cents: number }[],
  kind: IWhereKind,
): string | undefined {
  const total = parts.reduce((sum, part) => sum + part.cents, 0);
  const top = [...parts].sort((a, b) => b.cents - a.cents)[0];
  if (!top || total <= 0) return undefined;
  if (parts.length === 1) {
    return kind === 'type' ? `tudo em ${top.name}` : `tudo num banco só: ${top.name}`;
  }
  const share = `${Math.round((top.cents / total) * 100)}%`;
  return kind === 'type' ? `${share} está em ${top.name}` : `${top.name} guarda ${share}`;
}

/** O que foi aplicado e resgatado no mês. */
export function monthConclusion(month: IInvestmentOverview['month'], money: Money): string {
  const applied = month.appliedCents > 0 ? `aplicou ${money(month.appliedCents)}` : null;
  const withdrawn = month.withdrawnCents > 0 ? `resgatou ${money(month.withdrawnCents)}` : null;
  if (applied && withdrawn) return `${applied} e ${withdrawn}`;
  return applied ?? withdrawn ?? 'nenhuma aplicação ou resgate';
}

/** Quanto o saldo andou da primeira foto até a última. */
export function evolutionConclusion(
  points: IInvestmentOverview['evolution'],
  money: Money,
): string | undefined {
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return undefined;
  const diff = last.cents - first.cents;
  const since = formatShortDate(first.date);
  if (diff === 0) return `igual a ${since}`;
  return `${money(Math.abs(diff))} a ${diff > 0 ? 'mais' : 'menos'} que em ${since}`;
}
