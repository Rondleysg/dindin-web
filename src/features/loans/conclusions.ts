import { formatShortMonth, plural } from '@shared/lib/format';
import { type ILoan, type ILoanPeriodFlow, type ILoanPortfolio } from './loans-api';

/**
 * As frases-conclusão da lista de empréstimos: o que o número quer dizer.
 * Recebem o formatador de dinheiro, que já respeita o modo "ocultar valores".
 * `undefined` quando não há o que concluir: o card fica só com o nome.
 */
type Money = (cents: number) => string;

export function remainingConclusion(totals: ILoanPortfolio['totals'], money: Money): string {
  return totals.remainingCents > 0
    ? `faltam ${money(totals.remainingCents)} para voltar`
    : 'tudo já voltou';
}

/** Este mês ou esta semana: quanto do previsto já chegou. */
export function periodConclusion(flow: ILoanPeriodFlow, money: Money): string {
  if (flow.expectedCents <= 0) {
    return flow.receivedCents > 0 ? `recebeu ${money(flow.receivedCents)}` : 'nada previsto';
  }
  if (flow.outstandingCents <= 0) return 'tudo recebido';
  return `recebeu ${money(flow.receivedCents)} de ${money(flow.expectedCents)}`;
}

/** O que ainda deve voltar, do mês atual até o último mês do gráfico. */
export function monthlyConclusion(
  monthly: ILoanPortfolio['monthly'],
  currentMonth: string,
  money: Money,
): string | undefined {
  const ahead = monthly.filter((m) => m.month >= currentMonth);
  const last = ahead.at(-1);
  if (!last) return undefined;
  const cents = ahead.reduce((sum, m) => sum + m.outstandingCents, 0);
  if (cents <= 0) return 'nada mais previsto para voltar';
  return `até ${formatShortMonth(last.month, currentMonth.slice(0, 4))}, devem voltar ${money(cents)}`;
}

/** Quem tem a maior parte do que falta voltar. */
export function byPersonConclusion(
  people: ILoanPortfolio['byPerson'],
  money: Money,
): string | undefined {
  const top = [...people].sort((a, b) => b.remainingCents - a.remainingCents)[0];
  if (!top || top.remainingCents <= 0) return undefined;
  return `${top.personName} tem a maior parte: ${money(top.remainingCents)}`;
}

/** Um empréstimo: em dia, atrasado, quitado ou perdido, em uma frase. */
export function loanConclusion(loan: ILoan, money: Money): string {
  const { progress } = loan;
  switch (progress.situation) {
    case 'LOST':
      return `dado como perdido: ${money(progress.lossCents)}`;
    case 'PAID_OFF':
      return `quitado: voltou ${money(progress.receivedCents)}, com ${money(progress.realizedProfitCents)} de lucro`;
    case 'OVERDUE':
      return `${plural(progress.overdueInstallmentsCount, 'parcela atrasada', 'parcelas atrasadas')}: ${money(progress.overdueCents)}`;
    case 'ON_TIME':
      return `em dia: faltam ${money(progress.remainingCents)} em ${plural(progress.remainingInstallmentsCount, 'parcela', 'parcelas')}`;
  }
}
