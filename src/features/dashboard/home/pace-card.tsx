import { plural } from '@shared/lib/format';
import { PaceChart } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { paceMessage } from './pace-message';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';

/** O ritmo de gasto: a área do mês contra a média, com o marcador de hoje. */
export function PaceCard({ pace }: { readonly pace: IDashboard['pace'] }) {
  const { formatCents, maskMoney } = useMoneyFormat();
  const base = `média de ${plural(pace.baseMonths, 'mês', 'meses')}`;
  return (
    <Panel title="ritmo de gasto" axis="o meu gasto acumulado, pela data do lançamento">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <p className="text-2xl font-extrabold whitespace-nowrap tabular-nums">
          <Money cents={pace.spentCents} />
        </p>
        {pace.baseMonths > 0 && (
          <p className="text-sm whitespace-nowrap text-ink-muted tabular-nums">
            média: <Money cents={pace.averageToDateCents} />
          </p>
        )}
      </div>
      <p className="text-sm font-semibold">{maskMoney(paceMessage(pace))}</p>
      <PaceChart
        days={pace.days}
        today={pace.today}
        format={formatCents}
        label={`o meu gasto acumulado no mês contra a ${base}`}
      />
      <div className="flex gap-4 text-xs text-ink-muted" aria-hidden>
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-3 rounded-full bg-series-2" /> meu gasto
        </span>
        {pace.baseMonths > 0 && (
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-3 rounded-full bg-ink-muted" /> {base}
          </span>
        )}
      </div>
    </Panel>
  );
}
