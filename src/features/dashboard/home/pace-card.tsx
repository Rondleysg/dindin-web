import { plural } from '@shared/lib/format';
import { ChartLegend, PaceChart, projectPace } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { paceMessage } from './pace-message';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';

/** O ritmo de gasto: a área do mês contra a média, com o marcador de hoje. */
export function PaceCard({
  pace,
  className,
}: {
  readonly pace: IDashboard['pace'];
  readonly className?: string;
}) {
  const { formatCents, maskMoney } = useMoneyFormat();
  const base = `média de ${plural(pace.baseMonths, 'mês', 'meses')}`;
  return (
    <Panel
      title="ritmo de gasto"
      conclusion={maskMoney(paceMessage(pace))}
      axis="o meu gasto acumulado, pela data do lançamento"
      className={className}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Money cents={pace.spentCents} size="card" className="whitespace-nowrap" />
        {pace.baseMonths > 0 && (
          <p className="text-sm whitespace-nowrap text-ink-muted tabular-nums">
            média: <Money cents={pace.averageToDateCents} />
          </p>
        )}
      </div>
      <PaceChart
        days={pace.days}
        today={pace.today}
        format={formatCents}
        label={`o meu gasto acumulado no mês contra a ${base}`}
      />
      <ChartLegend
        items={[
          { key: 'spent', label: 'meu gasto', className: 'bg-series-2' },
          ...(projectPace(pace.days, pace.today) === null
            ? []
            : [
                {
                  key: 'projected',
                  label: 'previsto',
                  swatch: 'dashed' as const,
                  className: 'border-series-2/60',
                },
              ]),
          ...(pace.baseMonths > 0
            ? [{ key: 'average', label: base, className: 'bg-ink-muted' }]
            : []),
        ]}
      />
    </Panel>
  );
}
