import { useRef } from 'react';
import { useSearchParams } from 'react-router';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { formatMonth, formatShortDate, toCivilDate } from '@shared/lib/format';
import { Reveal } from '@shared/ui/motion/reveal';
import { type IDashboard } from './dashboard-api';
import { BillsCard } from './home/bills-card';
import { CashCard } from './home/cash-card';
import { CategoriesCard } from './home/categories-card';
import { IncomeSuggestions } from './home/income-suggestions';
import { InsightsStrip } from './home/insights-strip';
import { LeftoverCard } from './home/leftover-card';
import { MonthDetails } from './home/month-details';
import { PaceCard } from './home/pace-card';
import { TrendCard } from './home/trend-card';
import { UpcomingCard } from './home/upcoming-card';
import { WealthCard } from './home/wealth-card';
import { useMonthSummary } from './use-dashboard';
import { DURATION, EASE_OUT, FIRST_LOAD } from '@shared/ui/motion/presets';
import { ErrorState, Loading, Skeleton, SkeletonChart, SkeletonKpi } from '@shared/ui/states';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** `2026-12` + 1 → `2027-01`. */
function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  const index = year * 12 + (monthNumber - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

/** Quanto o mês desliza ao trocar, na direção da seta. */
const SLIDE_PX = 32;

function DashboardBody({ summary }: { readonly summary: IDashboard }) {
  const startsInMonth = summary.startDate?.slice(0, 7) === summary.month;
  return (
    <div className="space-y-4">
      {summary.beforeStart && (
        <p className="rounded-field border border-line bg-raised px-4 py-3 text-sm">
          este mês é de antes da data de início: aparece só o histórico, sem as contas de antes.
        </p>
      )}
      {startsInMonth && summary.startDate && (
        <p className="text-sm text-ink-muted">
          conta a partir de {formatShortDate(summary.startDate)}, a data de início.
        </p>
      )}
      <InsightsStrip insights={summary.insights} />
      <IncomeSuggestions suggestions={summary.incomeSuggestions} />
      {/*
        Em cima, a sobra manda: larga e alta, com saldo e patrimônio ao lado.
        No meio, `dense` preenche os buracos: nenhuma largura fica com espaço vazio.
      */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        <LeftoverCard
          summary={summary}
          className="min-h-80 rounded-[2rem] md:col-span-2 xl:row-span-2"
        />
        <CashCard summary={summary} />
        <WealthCard wealth={summary.wealth} />
      </div>
      <div className="grid grid-flow-row-dense gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        <PaceCard pace={summary.pace} className="2xl:row-span-2" />
        <CategoriesCard summary={summary} className="md:col-span-2 2xl:row-span-2" />
        <BillsCard bills={summary.bills} />
        <UpcomingCard
          upcoming={summary.upcoming}
          className="md:col-span-2 xl:col-span-2 2xl:col-span-1"
        />
      </div>
      {/* Abaixo da dobra: aparecem ao rolar até eles. */}
      <Reveal>
        <TrendCard summary={summary} />
      </Reveal>
      <Reveal>
        <MonthDetails summary={summary} />
      </Reveal>
    </div>
  );
}

/**
 * O início: o mês escolhido em cards, com os números principais em cima.
 * Trocar de mês desliza na direção da seta; um refetch sem mudança não anima.
 */
export function MonthSummary() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('mes');
  const month = requested && MONTH.test(requested) ? requested : toCivilDate().slice(0, 7);
  const summary = useMonthSummary(month);
  const reduce = useReducedMotion();
  const direction = useRef(0);
  const firstMonth = useRef<string | null>(null);
  const goTo = (delta: number): void => {
    direction.current = delta;
    setParams({ mes: shiftMonth(month, delta) }, { replace: true });
  };
  const data = summary.data;
  if (data && firstMonth.current === null) firstMonth.current = data.month;
  const isFirst = data?.month === firstMonth.current && direction.current === 0;
  const slide = direction.current * SLIDE_PX;

  return (
    <section aria-label="resumo do mês" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold tracking-tight">{formatMonth(month)}</h2>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="mês anterior"
            onClick={() => goTo(-1)}
            className="size-10 rounded-full border border-line font-bold transition-transform hover:bg-raised active:scale-95"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="próximo mês"
            onClick={() => goTo(1)}
            className="size-10 rounded-full border border-line font-bold transition-transform hover:bg-raised active:scale-95"
          >
            ›
          </button>
        </div>
      </div>
      {summary.isPending && (
        <Loading label="carregando o resumo">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Skeleton className="h-80 rounded-[2rem] md:col-span-2 xl:row-span-2 xl:h-auto" />
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
          <SkeletonChart />
        </Loading>
      )}
      {summary.isError && (
        <ErrorState title="Não foi possível carregar o resumo do mês." onRetry={summary.refetch} />
      )}
      {data && (
        <div
          aria-busy={summary.isPlaceholderData}
          className={clsx(
            'overflow-x-clip transition-opacity',
            summary.isPlaceholderData && 'opacity-60',
          )}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={data.month}
              variants={FIRST_LOAD}
              initial={reduce ? false : isFirst ? 'hidden' : { opacity: 0, x: slide }}
              animate={isFirst ? 'shown' : { opacity: 1, x: 0 }}
              exit={reduce ? { opacity: 1 } : { opacity: 0, x: -slide }}
              transition={{ duration: DURATION.slide, ease: EASE_OUT }}
            >
              <DashboardBody summary={data} />
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </section>
  );
}
