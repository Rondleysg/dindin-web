import { useState } from 'react';
import { clsx } from 'clsx';
import { plural } from '@shared/lib/format';
import { Button } from '@shared/ui/button';
import { LoanChart } from './loan-chart';
import { LoanForm } from './loan-form';
import { rateLabel } from './loan-labels';
import { LoanTile } from './loan-tile';
import { type ILoanPeriodFlow } from './loans-api';
import { useLoans, usePortfolio } from './use-loans';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import {
  EmptyState,
  ErrorState,
  Loading,
  SkeletonChart,
  SkeletonKpi,
  SkeletonList,
} from '@shared/ui/states';

function Stat({
  label,
  cents,
  hint,
  tone,
}: {
  readonly label: string;
  readonly cents: number;
  readonly hint?: string;
  readonly tone?: 'negative' | 'positive';
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 sm:p-5">
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <p
        className={clsx(
          'mt-1 text-xl font-extrabold tracking-tight whitespace-nowrap tabular-nums sm:text-2xl',
          tone === 'negative' && cents > 0 && 'text-negative',
          tone === 'positive' && cents > 0 && 'text-positive',
        )}
      >
        <Money cents={cents} />
      </p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

function Flow({ title, flow }: { readonly title: string; readonly flow: ILoanPeriodFlow }) {
  return (
    <section
      aria-label={title}
      className="space-y-2 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="font-bold">{title}</h2>
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-ink-muted">previsto</dt>
          <dd className="font-bold tabular-nums">
            <Money cents={flow.expectedCents} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">recebido</dt>
          <dd className="font-bold text-positive tabular-nums">
            <Money cents={flow.receivedCents} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">falta</dt>
          <dd className="font-bold tabular-nums">
            <Money cents={flow.outstandingCents} />
          </dd>
        </div>
      </dl>
    </section>
  );
}

/** A carteira de empréstimos: o que está na rua, o que voltou e quanto disso é lucro. */
export function LoansPage() {
  const { formatCents } = useMoneyFormat();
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
          <div className="grid gap-4 sm:grid-cols-3">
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
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
            <Stat
              label="na rua"
              cents={data.totals.capitalAtRiskCents}
              hint={plural(data.totals.activeLoansCount, 'ativo', 'ativos')}
            />
            <Stat label="já voltou" cents={data.totals.receivedCents} />
            <Stat label="lucro realizado" cents={data.totals.realizedProfitCents} tone="positive" />
            <Stat
              label="a receber"
              cents={data.totals.remainingCents}
              hint={`${formatCents(data.totals.profitToReceiveCents)} de lucro`}
            />
            <Stat
              label="atrasado"
              cents={data.totals.overdueCents}
              tone="negative"
              hint={
                data.totals.overdueLoansCount > 0
                  ? plural(data.totals.overdueLoansCount, 'empréstimo', 'empréstimos')
                  : undefined
              }
            />
            <div className="rounded-card border border-line bg-surface p-4 sm:p-5">
              <p className="text-xs font-semibold text-ink-muted">taxa média</p>
              <p className="mt-1 text-xl font-extrabold tracking-tight whitespace-nowrap tabular-nums sm:text-2xl">
                {rateLabel(data.totals.averageMonthlyRatePercent)}
              </p>
              {data.totals.lossCents > 0 && (
                <p className="mt-1 text-xs text-negative">
                  <Money cents={data.totals.lossCents} /> perdido
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Flow title="este mês" flow={data.currentMonth} />
            <Flow title="esta semana" flow={data.currentWeek} />
          </div>

          <section className="space-y-2 rounded-card border border-line bg-surface p-5">
            <h2 className="font-bold">mês a mês</h2>
            <LoanChart months={data.monthly} />
          </section>

          {data.byPerson.length > 1 && (
            <section className="space-y-2">
              <h2 className="font-bold">por pessoa</h2>
              <ul
                aria-label="por pessoa"
                className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
              >
                {data.byPerson.map((person) => (
                  <li key={person.personId} className="flex justify-between gap-3 px-5 py-3">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{person.personName}</span>
                      <span className="text-sm text-ink-muted">
                        {plural(person.activeLoansCount, 'ativo', 'ativos')} · lucro{' '}
                        <Money cents={person.realizedProfitCents} />
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block font-bold tabular-nums">
                        <Money cents={person.remainingCents} />
                      </span>
                      {person.overdueCents > 0 && (
                        <span className="text-sm text-negative">
                          <Money cents={person.overdueCents} /> atrasado
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {active.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-bold">ativos</h2>
          <ul aria-label="empréstimos ativos" className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
            {active.map((loan) => (
              <LoanTile key={loan.id} loan={loan} />
            ))}
          </ul>
        </section>
      )}
      {closed.length > 0 && (
        <section className="space-y-2">
          <h2 className="font-bold">encerrados</h2>
          <ul
            aria-label="empréstimos encerrados"
            className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3"
          >
            {closed.map((loan) => (
              <LoanTile key={loan.id} loan={loan} />
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}
