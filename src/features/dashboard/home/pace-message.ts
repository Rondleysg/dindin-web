import { formatCents } from '@shared/lib/format';
import { type IDashboard } from '../dashboard-api';
import { percentChange } from '@shared/lib/delta';

/** A frase do ritmo: como o gasto de agora se compara ao dos meses anteriores. */
export function paceMessage(pace: IDashboard['pace']): string {
  if (pace.baseMonths === 0) return 'ainda não há meses anteriores para comparar.';
  const change = percentChange(pace.spentCents, pace.averageToDateCents);
  const when = pace.today === null ? 'no mês inteiro' : `até o dia ${pace.today}`;
  if (change === null) return `${when}, você gastou ${formatCents(pace.spentCents)}.`;
  if (Math.abs(change) < 5) return `${when}, você está gastando como de costume.`;
  return change < 0
    ? `${when}, você gastou ${Math.abs(change)}% menos que a média.`
    : `${when}, você gastou ${change}% mais que a média.`;
}
