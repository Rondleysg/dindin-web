import { formatShortDate, plural } from '@shared/lib/format';
import { type IAgendaTotals, type IMonthAgenda } from './month-agenda';

/**
 * As frases-conclusão de recorrentes. Recebem o formatador de dinheiro, que já
 * respeita o modo "ocultar valores".
 */
type Money = (cents: number) => string;

/** "faltam 2 de 3 cobranças", "1 cobrança atrasou" ou "todas já foram cobradas". */
export function expenseConclusion(totals: IAgendaTotals): string {
  if (totals.count === 0) return 'nenhuma assinatura este mês';
  if (totals.lateCount > 0) {
    return totals.lateCount === 1
      ? '1 cobrança atrasou'
      : `${totals.lateCount} cobranças atrasaram`;
  }
  if (totals.dueCount === 0) return 'todas já foram cobradas';
  return `${totals.dueCount === 1 ? 'falta' : 'faltam'} ${totals.dueCount} de ${plural(totals.count, 'cobrança', 'cobranças')}`;
}

/** "falta 1 receita", "1 receita atrasou" ou "tudo já chegou". */
export function incomeConclusion(totals: IAgendaTotals): string {
  if (totals.count === 0) return 'nenhuma receita este mês';
  if (totals.lateCount > 0) {
    return totals.lateCount === 1 ? '1 receita atrasou' : `${totals.lateCount} receitas atrasaram`;
  }
  if (totals.dueCount === 0) return 'tudo já chegou';
  return `${totals.dueCount === 1 ? 'falta' : 'faltam'} ${plural(totals.dueCount, 'receita', 'receitas')}`;
}

/**
 * A frase da agenda: o atraso primeiro, depois o que falta sair, depois o que
 * falta entrar. "Spotify atrasou, era 03/12", "faltam 3 contas fixas este mês,
 * R$ 234,56" ou "o fixo do mês já caiu todo".
 */
export function agendaConclusion(agenda: IMonthAgenda, money: Money): string | undefined {
  if (agenda.items.length === 0) return undefined;
  const late = agenda.items.filter((item) => item.status === 'late');
  if (late.length === 1) return `${late[0]!.name} atrasou, era ${formatShortDate(late[0]!.date)}`;
  if (late.length > 1) return `${late.length} contas fixas atrasaram`;
  const { expense, income } = agenda;
  if (expense.dueCount > 0) {
    const verb = expense.dueCount === 1 ? 'falta' : 'faltam';
    return `${verb} ${plural(expense.dueCount, 'conta fixa', 'contas fixas')} este mês, ${money(expense.pendingCents)}`;
  }
  if (income.dueCount > 0) {
    return `falta cair ${plural(income.dueCount, 'receita', 'receitas')}, ${money(income.pendingCents)}`;
  }
  return 'o fixo do mês já caiu todo';
}
