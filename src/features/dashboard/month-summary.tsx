import { useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { formatShortDate } from '@shared/lib/format';
import { useMonthParam } from '@shared/lib/use-month-param';
import { MonthSwitcher } from '@shared/ui/month-switcher';
import { Reveal } from '@shared/ui/motion/reveal';
import { type IDashboard } from './dashboard-api';
import { BillsCard } from './home/bills-card';
import { CashCard } from './home/cash-card';
import { CategoriesCard } from './home/categories-card';
import { IncomeSuggestions } from './home/income-suggestions';
import { InsightsStrip } from './home/insights-strip';
import { AssistantQueue } from './home/assistant-queue';
import { LeftoverCard } from './home/leftover-card';
import { NextMonthCard } from './home/next-month-card';
import { FlowCard } from './home/flow-card';
import { PaceCard } from './home/pace-card';
import { TrendCard } from './home/trend-card';
import { UpcomingCard } from './home/upcoming-card';
import { WealthCard } from './home/wealth-card';
import { useMonthSummary } from './use-dashboard';
import { DURATION, EASE_OUT, FIRST_LOAD } from '@shared/ui/motion/presets';
import { ErrorState, Loading, Skeleton, SkeletonChart, SkeletonKpi } from '@shared/ui/states';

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
      <AssistantQueue insights={summary.assistantInsights} />
      <IncomeSuggestions suggestions={summary.incomeSuggestions} />
      {/*
        Em cima, a sobra manda. Até o `2xl` ela ocupa a linha inteira, com saldo
        e patrimônio lado a lado embaixo; no `2xl` os três cabem numa linha só,
        da mesma altura. Ocupar duas linhas deixaria a sobra alta e vazia.
      */}
      <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
        <LeftoverCard summary={summary} className="min-h-80 rounded-[2rem] md:col-span-2" />
        <CashCard summary={summary} />
        <WealthCard wealth={summary.wealth} />
      </div>
      {summary.nextMonth && <NextMonthCard next={summary.nextMonth} />}
      {/*
        No meio, cada linha junta cards de altura parecida, para nenhum ficar
        esticado e vazio. Até o `2xl`, `dense` põe o ritmo ao lado das faturas
        (o gráfico cresce até a altura delas) e categorias e próximos 7 dias
        ficam na linha inteira; no `2xl`, os quatro cabem numa linha.
      */}
      <div className="grid grid-flow-row-dense gap-4 md:grid-cols-2 2xl:grid-cols-4">
        <PaceCard pace={summary.pace} />
        <CategoriesCard summary={summary} className="md:col-span-2 2xl:col-span-1" />
        <BillsCard bills={summary.bills} />
        <UpcomingCard upcoming={summary.upcoming} className="md:col-span-2 2xl:col-span-1" />
      </div>
      {/* Abaixo da dobra: aparecem ao rolar até eles. */}
      <Reveal>
        <FlowCard summary={summary} />
      </Reveal>
      <Reveal>
        <TrendCard summary={summary} />
      </Reveal>
    </div>
  );
}

/**
 * O início: o mês escolhido em cards, com os números principais em cima.
 * Trocar de mês desliza na direção da seta; um refetch sem mudança não anima.
 */
export function MonthSummary() {
  const { month, shift } = useMonthParam();
  const summary = useMonthSummary(month);
  const reduce = useReducedMotion();
  const direction = useRef(0);
  const firstMonth = useRef<string | null>(null);
  const goTo = (delta: number): void => {
    direction.current = delta;
    shift(delta);
  };
  const data = summary.data;
  if (data && firstMonth.current === null) firstMonth.current = data.month;
  const isFirst = data?.month === firstMonth.current && direction.current === 0;
  const slide = direction.current * SLIDE_PX;

  return (
    <section aria-label="resumo do mês" className="space-y-4">
      <MonthSwitcher month={month} onShift={goTo} />
      {summary.isPending && (
        <Loading label="carregando o resumo">
          <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            <Skeleton className="h-80 rounded-[2rem] md:col-span-2" />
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
