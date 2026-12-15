import { Link } from 'react-router';
import { clsx } from 'clsx';
import { formatMonth, toCivilDate } from '@shared/lib/format';
import { Ring, Sparkline } from '@shared/ui/charts';
import { Delta } from '@shared/ui/delta';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { type IDashboard } from '../dashboard-api';
import { leftoverConclusion } from './conclusions';
import { unclassifiedIncomeLink } from './unclassified-income';

/**
 * O card herói: a conclusão do mês, a sobra realizada em número grande, o
 * anel do quanto da projetada já está na mão (o resto, tracejado, é previsto)
 * e a forma dos últimos 6 meses.
 */
export function LeftoverCard({
  summary,
  className,
}: {
  readonly summary: IDashboard;
  readonly className?: string;
}) {
  const { formatCents } = useMoneyFormat();
  const { realizedCents, projectedCents } = summary.leftover;
  const showRing = realizedCents > 0 && projectedCents > 0;
  const realizedShare = showRing ? Math.min(1, realizedCents / projectedCents) : 0;
  const previousName = formatMonth(summary.previous.month).split(' ')[0]!;

  return (
    <Panel
      title="sobra do mês"
      conclusion={leftoverConclusion(
        summary.leftover,
        summary.month,
        toCivilDate().slice(0, 7),
        formatCents,
      )}
      tone="brand"
      axis="a receita menos as faturas e os gastos do mês"
      className={className}
    >
      {/* O número e o anel ficam no meio do espaço que sobra, entre o título e a linha dos meses. */}
      <div className="flex flex-1 flex-col justify-center gap-4">
        <div className="flex items-center justify-between gap-6">
          <div className="min-w-0 space-y-3">
            <p className="text-xs font-semibold opacity-75">já sobrou</p>
            <Money
              cents={realizedCents}
              size="hero"
              signed
              meaning={realizedCents < 0 ? 'bad' : undefined}
              // No amarelo, a cor de ruim não lê bem: a seta e o "−" bastam.
              className={clsx(
                realizedCents < 0 ? 'flex' : 'block',
                'whitespace-nowrap text-on-brand',
              )}
            />
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium">
              <span>
                projetada{' '}
                <span className="font-bold">
                  <Money cents={projectedCents} signed />
                </span>
              </span>
              <span className="rounded-full bg-on-brand/10 px-2 py-0.5 [&_[data-meaning]]:text-on-brand">
                <Delta
                  now={realizedCents}
                  before={summary.previous.leftoverRealizedCents}
                  meaning="higherIsGood"
                  against={previousName}
                  mode="money"
                />
              </span>
            </div>
          </div>
          {showRing && (
            <Ring
              fraction={realizedShare}
              size={144}
              thickness={14}
              projected
              label={`${Math.round(realizedShare * 100)}% da sobra projetada já está realizada`}
              className="stroke-on-brand"
              trackClassName="stroke-on-brand/30"
              delay={0.3}
            >
              <span>
                <span className="block text-2xl font-extrabold tabular-nums">
                  {Math.round(realizedShare * 100)}%
                </span>
                <span className="block text-[0.65rem] font-semibold opacity-75">da projetada</span>
              </span>
            </Ring>
          )}
        </div>
        {summary.income.unclassifiedCount > 0 && (
          <p className="text-sm font-medium">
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
      {summary.trend.length > 1 && (
        <div className="space-y-2 border-t border-on-brand/15 pt-4">
          <p className="text-xs font-semibold opacity-75">sobra nos últimos 6 meses</p>
          <Sparkline
            values={summary.trend.map((t) => t.leftoverCents)}
            label="a sobra dos últimos 6 meses"
            className="h-16 w-full text-on-brand xl:h-24"
          />
        </div>
      )}
    </Panel>
  );
}
