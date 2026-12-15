import { formatShortMonth } from '@shared/lib/format';
import { TrendBars } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { trendConclusion } from './conclusions';

/** Os últimos 6 meses: a receita e o meu gasto, e a sobra e o saldo nas contas de cada um. */
export function TrendCard({ summary }: { readonly summary: IDashboard }) {
  const { formatCents, formatSignedCents } = useMoneyFormat();
  const year = summary.month.slice(0, 4);
  return (
    <Panel
      title="últimos 6 meses"
      conclusion={trendConclusion(summary.trend)}
      axis="a receita e o meu gasto; embaixo, a sobra e o saldo nas contas de cada mês"
    >
      <TrendBars
        months={summary.trend.map((t) => ({
          key: t.month,
          label: formatShortMonth(t.month, year),
          income: t.incomeCents,
          expense: t.myExpenseCents,
          leftover: t.leftoverCents,
          cash: t.cashBalanceCents,
        }))}
        format={formatCents}
        formatLeftover={formatSignedCents}
        label="o que entrou e o meu gasto, mês a mês"
      />
    </Panel>
  );
}
