import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { Button } from '@shared/ui/button';
import { LoanForm } from './loan-form';
import { LoanTile } from './loan-tile';
import { useLoans, usePortfolio } from './use-loans';
import { Reveal } from '@shared/ui/motion/reveal';
import {
  ByPersonCard,
  MonthlyCard,
  PeriodCard,
  PortfolioKpis,
  RemainingCard,
} from './portfolio-cards';
import {
  EmptyState,
  ErrorState,
  Loading,
  Skeleton,
  SkeletonChart,
  SkeletonKpi,
  SkeletonList,
} from '@shared/ui/states';

/** A carteira de empréstimos: o que está na rua, o que voltou e quanto disso é lucro. */
export function LoansPage() {
  const reduce = useReducedMotion();
  const portfolio = usePortfolio();
  const loans = useLoans();
  const [creating, setCreating] = useState(false);
  const data = portfolio.data;
  const active = (loans.data ?? []).filter(
    (l) => l.progress.situation === 'ON_TIME' || l.progress.situation === 'OVERDUE',
  );
  const closed = (loans.data ?? []).filter((l) => !active.includes(l));

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold tracking-tight">empréstimos</h1>
          <p className="text-ink-muted">
            dinheiro emprestado a juros. As parcelas chegam pelo extrato.
          </p>
        </div>
        <Button variant="dark" className="h-10" onClick={() => setCreating(!creating)}>
          {creating ? 'fechar' : 'novo empréstimo'}
        </Button>
      </div>

      {creating && <LoanForm onDone={() => setCreating(false)} />}

      {(portfolio.isPending || loans.isPending) && (
        <Loading label="carregando os empréstimos">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-72 rounded-[2rem] sm:col-span-2 xl:row-span-2 xl:h-auto" />
            <SkeletonKpi />
            <SkeletonKpi />
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
          <SkeletonChart />
          <SkeletonList rows={3} />
        </Loading>
      )}
      {(portfolio.isError || loans.isError) && (
        <ErrorState
          title="Não foi possível carregar os empréstimos."
          onRetry={() => Promise.all([portfolio.refetch(), loans.refetch()])}
        />
      )}

      {data && loans.data?.length === 0 && !creating && (
        <EmptyState
          title={
            <>nenhum empréstimo ainda. Use &quot;novo empréstimo&quot; para cadastrar o primeiro.</>
          }
        />
      )}

      {data && data.totals.loansCount > 0 && (
        <>
          {/*
            Em cima, o destaque e os 4 números. No `xl`, o destaque ocupa duas
            linhas, a altura dos números em 2×2 ao lado.
          */}
          <motion.div
            variants={FIRST_LOAD}
            initial={reduce ? false : 'hidden'}
            animate="shown"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <RemainingCard
              totals={data.totals}
              className="rounded-[2rem] sm:col-span-2 xl:row-span-2"
            />
            <PortfolioKpis totals={data.totals} />
          </motion.div>

          <div className="grid gap-4 md:grid-cols-2">
            <PeriodCard title="este mês" flow={data.currentMonth} />
            <PeriodCard title="esta semana" flow={data.currentWeek} />
          </div>

          {data.monthly.length > 0 && (
            <Reveal>
              <MonthlyCard monthly={data.monthly} />
            </Reveal>
          )}

          {data.byPerson.length > 1 && (
            <Reveal>
              <ByPersonCard people={data.byPerson} />
            </Reveal>
          )}
        </>
      )}

      {active.length > 0 && (
        <Reveal className="space-y-2">
          <h2 className="font-bold">ativos</h2>
          <ul aria-label="empréstimos ativos" className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {active.map((loan) => (
              <LoanTile key={loan.id} loan={loan} />
            ))}
          </ul>
        </Reveal>
      )}
      {closed.length > 0 && (
        <Reveal className="space-y-2">
          <h2 className="font-bold">encerrados</h2>
          <ul
            aria-label="empréstimos encerrados"
            className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3"
          >
            {closed.map((loan) => (
              <LoanTile key={loan.id} loan={loan} muted />
            ))}
          </ul>
        </Reveal>
      )}
    </section>
  );
}
