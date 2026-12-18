import { SegmentedBar } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { wealthConclusion } from './conclusions';

/** Quanto tenho agora: o que está nas contas e investido. */
export function WealthCard({
  wealth,
  className,
}: {
  readonly wealth: IDashboard['wealth'];
  readonly className?: string;
}) {
  const { formatCents } = useMoneyFormat();
  const parts = [
    { key: 'accounts', name: 'nas contas', value: wealth.accountsCents, className: 'bg-series-1' },
    {
      key: 'investments',
      name: 'investimentos',
      value: wealth.investmentsCents,
      className: 'bg-series-2',
    },
  ];
  return (
    <Panel
      title="patrimônio"
      conclusion={wealthConclusion(wealth, formatCents)}
      axis="agora, seja qual for o mês"
      className={className}
    >
      <Money
        cents={wealth.netCents}
        size="kpi"
        signed={wealth.netCents < 0}
        className="block whitespace-nowrap"
      />
      <SegmentedBar
        segments={parts.map(({ key, value, className }) => ({
          key,
          value: Math.max(0, value),
          className,
        }))}
        label="do que o patrimônio é feito"
      />
      <dl className="space-y-1.5 text-sm">
        {parts.map((part) => (
          <div key={part.key} className="flex items-center justify-between gap-3">
            <dt className="flex items-center gap-2 text-ink-muted">
              <span aria-hidden className={`size-2.5 rounded-sm ${part.className}`} />
              {part.name}
            </dt>
            <dd className="tabular-nums">
              <Money cents={part.value} />
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}
