import { formatShortMonth, formatSignedCents, formatCents } from '@shared/lib/format';
import { TrendBars } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';
import { Card } from './card';

/** Os últimos 6 meses: o que entrou e o meu gasto, e a sobra de cada um. */
export function TrendCard({ summary }: { readonly summary: IDashboard }) {
  const year = summary.month.slice(0, 4);
  return (
    <Card
      title="últimos 6 meses"
      axis="o que entrou e o meu gasto; embaixo, a sobra realizada de cada mês"
    >
      <TrendBars
        months={summary.trend.map((t) => ({
          key: t.month,
          label: formatShortMonth(t.month, year),
          income: t.incomeCents,
          expense: t.myExpenseCents,
          leftover: t.leftoverCents,
        }))}
        format={formatCents}
        formatLeftover={formatSignedCents}
        label="o que entrou e o meu gasto, mês a mês"
      />
    </Card>
  );
}
