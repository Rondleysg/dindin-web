import { motion, useReducedMotion } from 'motion/react';
import {
  formatMonth,
  formatShortDate,
  formatShortMonth,
  plural,
  shiftMonth,
  toCivilDate,
} from '@shared/lib/format';
import { CalendarHeatmap } from '@shared/ui/charts';
import { AttentionIcon, WarningIcon } from '@shared/ui/icons';
import { KpiCard } from '@shared/ui/kpi-card';
import { Money } from '@shared/ui/money';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { Panel } from '@shared/ui/panel';
import { Skeleton, SkeletonKpi } from '@shared/ui/states';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { heatmapConclusion } from './conclusions';
import { datesOf, type IPeriodControls } from './movement-filters';
import { type IMovementFilters, type IMovementSummary } from './movements-api';
import { useMovementSummary } from './use-movements';

const ARROW =
  'grid size-10 place-items-center rounded-full border border-line font-bold transition-transform hover:bg-raised active:scale-95 disabled:pointer-events-none disabled:opacity-30';

/**
 * "‹ dezembro de 2026 ›": troca o mês do extrato. A seta para a frente para no
 * mês atual, a não ser que já haja lançamento depois dele (parcelas que o
 * banco lançou para os próximos meses). Fora do mês, diz o período e volta.
 */
export function PeriodSwitcher({
  controls,
  filters,
}: {
  readonly controls: IPeriodControls;
  readonly filters: IMovementFilters;
}) {
  const { period, setMonth, setAll } = controls;
  const current = toCivilDate().slice(0, 7);
  const month = period.kind === 'month' ? period.month : current;
  const { from: _from, to: _to, ...rest } = filters;
  const ahead = useMovementSummary(
    { ...rest, from: `${shiftMonth(month, 1)}-01` },
    period.kind === 'month' && month >= current,
  );
  const canGoForward = month < current || (ahead.data?.count ?? 0) > 0;

  if (period.kind !== 'month') {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-2xl font-extrabold tracking-tight">
          {period.kind === 'all'
            ? 'todo o histórico'
            : `${period.from ? `de ${formatShortDate(period.from)}` : 'até'} ${period.to ? `${period.from ? 'a ' : ''}${formatShortDate(period.to)}` : 'em diante'}`}
        </h2>
        <button
          type="button"
          onClick={() => setMonth(current)}
          className="text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          voltar ao mês
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-extrabold tracking-tight">{formatMonth(month)}</h2>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setAll(true)}
          className="mr-2 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          todo o histórico
        </button>
        <button
          type="button"
          aria-label="mês anterior"
          onClick={() => setMonth(shiftMonth(month, -1))}
          className={ARROW}
        >
          ‹
        </button>
        <button
          type="button"
          aria-label="próximo mês"
          disabled={!canGoForward}
          onClick={() => setMonth(shiftMonth(month, 1))}
          className={ARROW}
        >
          ›
        </button>
      </div>
    </div>
  );
}

function ReviewKpi({
  count,
  onReview,
}: {
  readonly count: number | undefined;
  readonly onReview: () => void;
}) {
  return (
    <KpiCard
      label="a revisar"
      value={
        count === undefined ? (
          <Skeleton className="h-9 w-20" />
        ) : count > 0 ? (
          <span className="flex items-center gap-2 text-3xl font-extrabold tracking-tight text-attention tabular-nums">
            <AttentionIcon className="size-6 shrink-0" strokeWidth={2.2} />
            {count}
          </span>
        ) : (
          <span>
            <StatusBadge status="good">tudo em dia</StatusBadge>
          </span>
        )
      }
      hint={
        count !== undefined && count > 0 ? (
          <button
            type="button"
            onClick={onReview}
            className="font-semibold text-ink underline underline-offset-4"
          >
            revisar agora
          </button>
        ) : (
          'a fila inteira, de qualquer período'
        )
      }
    />
  );
}

/** Os 4 números do recorte: entradas, saídas, saldo e a fila de revisão. */
function StatementKpis({
  summary,
  previous,
  against,
  reviewCount,
  onReview,
}: {
  readonly summary: IMovementSummary;
  readonly previous: IMovementSummary | undefined;
  readonly against: string;
  readonly reviewCount: number | undefined;
  readonly onReview: () => void;
}) {
  const balance = summary.inCents - summary.outCents;
  return (
    <>
      <KpiCard
        label="entradas"
        cents={summary.inCents}
        meaning="good"
        delta={
          previous ? { before: previous.inCents, meaning: 'higherIsGood', against } : undefined
        }
        hint={plural(summary.count, 'lançamento', 'lançamentos') + ' no período'}
      />
      <KpiCard
        label="saídas"
        cents={summary.outCents}
        delta={
          previous ? { before: previous.outCents, meaning: 'higherIsBad', against } : undefined
        }
        hint="sem pagamento de fatura nem transferência entre as suas contas"
      />
      <KpiCard
        label="saldo"
        value={
          <span
            className={balance < 0 ? 'flex items-center gap-2 text-bad' : 'flex items-center gap-2'}
          >
            {balance < 0 && <WarningIcon className="size-6 shrink-0" strokeWidth={2.2} />}
            <Money
              cents={balance}
              size="kpi"
              signed
              meaning={balance > 0 ? 'good' : undefined}
              animate
              className="whitespace-nowrap"
            />
          </span>
        }
        hint={balance > 0 ? 'sobrou' : balance < 0 ? 'faltou' : 'entrou o mesmo que saiu'}
      />
      <ReviewKpi count={reviewCount} onReview={onReview} />
    </>
  );
}

/**
 * O topo do extrato: o calendário de calor do mês (quando o período é um mês)
 * e os 4 números. No `xl`, o calendário ocupa duas linhas, a altura dos
 * números em 2×2 ao lado.
 */
export function StatementOverview({
  controls,
  filters,
  summary,
  reviewCount,
  onReview,
}: {
  readonly controls: IPeriodControls;
  readonly filters: IMovementFilters;
  readonly summary: ReturnType<typeof useMovementSummary>;
  readonly reviewCount: number | undefined;
  readonly onReview: () => void;
}) {
  const reduce = useReducedMotion();
  const { formatCents } = useMoneyFormat();
  const { period } = controls;
  const today = toCivilDate();
  const monthPeriod = period.kind === 'month' ? period : null;
  const month = monthPeriod?.month ?? today.slice(0, 7);
  // O calendário mostra sempre o mês inteiro, mesmo com um dia escolhido.
  const { from: _from, to: _to, ...rest } = filters;
  const monthFilters = { ...rest, ...datesOf({ kind: 'month', month, day: null }) };
  const wholeMonth = useMovementSummary(monthFilters, monthPeriod !== null);
  const previousMonth = shiftMonth(month, -1);
  const previous = useMovementSummary(
    { ...rest, ...datesOf({ kind: 'month', month: previousMonth, day: null }) },
    monthPeriod !== null && monthPeriod.day === null,
  );

  if (summary.isPending || (monthPeriod && wholeMonth.isPending)) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {monthPeriod && (
          <Skeleton className="h-96 rounded-card sm:col-span-2 xl:row-span-2 xl:h-auto" />
        )}
        <SkeletonKpi />
        <SkeletonKpi />
        <SkeletonKpi />
        <SkeletonKpi />
      </div>
    );
  }
  if (!summary.data) return null;

  return (
    <motion.div
      variants={FIRST_LOAD}
      initial={reduce ? false : 'hidden'}
      animate="shown"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {monthPeriod && wholeMonth.data && (
        <Panel
          title="dia a dia"
          conclusion={heatmapConclusion(wholeMonth.data.days, month, monthPeriod.day, formatCents)}
          className="sm:col-span-2 xl:row-span-2"
        >
          <CalendarHeatmap
            month={month}
            days={wholeMonth.data.days.map((day) => ({
              date: day.date,
              cents: day.outCents,
              inCents: day.inCents,
              count: day.count,
            }))}
            today={today}
            selected={monthPeriod.day}
            onSelect={controls.setDay}
            format={formatCents}
            label={`o que saiu em cada dia de ${formatMonth(month)}`}
          />
        </Panel>
      )}
      <StatementKpis
        summary={summary.data}
        // Só o mês inteiro se compara com o mês anterior; um dia ou um período livre, não.
        previous={monthPeriod?.day === null ? previous.data : undefined}
        against={formatShortMonth(previousMonth, today.slice(0, 4))}
        reviewCount={reviewCount}
        onReview={onReview}
      />
    </motion.div>
  );
}
