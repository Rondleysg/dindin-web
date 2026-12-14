import { Link } from 'react-router';
import { formatMonth } from '@shared/lib/format';
import { AnimatedNumber, Ring, Sparkline } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { heroNumberClass } from '@shared/ui/hero-number';
import { unclassifiedIncomeLink } from './unclassified-income';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';

/**
 * A sobra: o número que conta, o anel do quanto da projetada já está na mão,
 * a diferença para o mês anterior e a forma dos últimos 6 meses.
 */
export function LeftoverCard({ summary }: { readonly summary: IDashboard }) {
  const { formatSignedCents } = useMoneyFormat();
  const { realizedCents, projectedCents } = summary.leftover;
  const difference = realizedCents - summary.previous.leftoverRealizedCents;
  const showRing = realizedCents > 0 && projectedCents > 0;
  const previousName = formatMonth(summary.previous.month).split(' ')[0];

  return (
    <Panel title="sobra do mês" tone="brand" axis="a receita menos as faturas e os gastos do mês">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <AnimatedNumber
            value={realizedCents}
            format={formatSignedCents}
            className={heroNumberClass(formatSignedCents(realizedCents))}
          />
          <p className="mt-2 text-sm font-medium">
            projetada:{' '}
            <span className="font-bold tabular-nums">
              <Money cents={projectedCents} signed />
            </span>
          </p>
          <p className="text-sm font-medium opacity-80">
            {difference === 0
              ? `igual a ${previousName}`
              : `${formatSignedCents(difference)} em relação a ${previousName}`}
          </p>
          {summary.income.unclassifiedCount > 0 && (
            <p className="mt-2 text-sm font-medium">
              sem contar <Money cents={summary.income.unclassifiedCents} /> em entradas.{' '}
              <Link
                to={unclassifiedIncomeLink(summary.month)}
                className="font-bold underline underline-offset-4"
              >
                classificar
              </Link>
              <span className="block opacity-80">
                se todas forem receita:{' '}
                <span className="font-bold tabular-nums">
                  <Money cents={realizedCents + summary.income.unclassifiedCents} signed />
                </span>
              </span>
            </p>
          )}
        </div>
        {showRing && (
          <Ring
            fraction={realizedCents / projectedCents}
            label={`${Math.round(Math.min(1, realizedCents / projectedCents) * 100)}% da sobra projetada já está realizada`}
            className="stroke-on-brand"
            trackClassName="stroke-on-brand/15"
            delay={0.3}
          />
        )}
      </div>
      {summary.trend.length > 1 && (
        <div className="mt-auto flex items-end justify-between gap-4">
          <p className="text-xs font-semibold opacity-75">sobra nos últimos 6 meses</p>
          <Sparkline
            values={summary.trend.map((t) => t.leftoverCents)}
            label="a sobra dos últimos 6 meses"
            className="h-10 w-32 text-on-brand"
          />
        </div>
      )}
    </Panel>
  );
}
