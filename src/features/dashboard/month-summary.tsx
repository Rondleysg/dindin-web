import { type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { clsx } from 'clsx';
import { occurrenceLabel } from '@features/recurrences/recurrence-labels';
import {
  formatCents,
  formatMonth,
  formatShortDate,
  formatSignedCents,
  toCivilDate,
} from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { type IMonthSummary, type ITimeAxis } from './dashboard-api';
import { useMonthSummary } from './use-dashboard';

/** Em que data cada número foi contado, dito para quem lê. */
const AXIS_COPY: Record<ITimeAxis, string> = {
  MOVEMENT_DATE: 'pela data do lançamento',
  COMPETENCIA: 'pela fatura que vence no mês',
  CASH_DATE: 'pela data em que o dinheiro entrou',
  LIFETIME: 'de todos os meses',
};

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;

/** `2026-12` + 1 → `2027-01`. */
function shiftMonth(month: string, delta: number): string {
  const [year, monthNumber] = month.split('-').map(Number) as [number, number];
  const index = year * 12 + (monthNumber - 1) + delta;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`;
}

function Line({
  label,
  value,
  strong = false,
}: {
  readonly label: string;
  readonly value: string;
  readonly strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className={strong ? 'font-semibold' : 'text-ink-muted'}>{label}</dt>
      <dd className={clsx('tabular-nums', strong && 'text-base font-bold')}>{value}</dd>
    </div>
  );
}

function Panel({
  title,
  axis,
  children,
}: {
  readonly title: string;
  readonly axis: string;
  readonly children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      <div>
        <h3 className="font-bold">{title}</h3>
        <p className="text-xs text-ink-muted">{axis}</p>
      </div>
      <dl className="space-y-1.5">{children}</dl>
    </section>
  );
}

function SummaryBody({ summary }: { readonly summary: IMonthSummary }) {
  const { income, myExpense, bills, otherExpenses, people, loans, leftover, categories } = summary;
  const hasLoans = loans.expectedCents + loans.receivedCents + loans.lentCents > 0;
  const peopleLeft = Math.max(0, people.expectedCents - people.receivedCents);
  const startsInMonth = summary.startDate?.slice(0, 7) === summary.month;
  const biggest = Math.max(1, ...categories.items.map((item) => item.cents));

  return (
    <div className="space-y-6">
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

      <section
        aria-label="sobra do mês"
        className="grid gap-4 rounded-card bg-brand p-6 text-on-brand sm:grid-cols-2"
      >
        <div>
          <p className="text-sm font-semibold">sobra realizada</p>
          <p className="text-4xl font-extrabold tracking-tight tabular-nums">
            {formatSignedCents(leftover.realizedCents)}
          </p>
          <p className="mt-1 text-xs font-medium opacity-80">o que já entrou menos o que já saiu</p>
        </div>
        <div>
          <p className="text-sm font-semibold">sobra projetada</p>
          <p className="text-4xl font-extrabold tracking-tight tabular-nums">
            {formatSignedCents(leftover.projectedCents)}
          </p>
          <p className="mt-1 text-xs font-medium opacity-80">
            somando o que ainda é esperado até o fim do mês
          </p>
        </div>
      </section>

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        <Panel title="receita" axis={AXIS_COPY[income.axis]}>
          <Line label="recebida" value={formatCents(income.receivedCents)} />
          <Line label="ainda esperada" value={formatCents(income.expectedCents)} />
          <Line
            label="total do mês"
            value={formatCents(income.receivedCents + income.expectedCents)}
            strong
          />
        </Panel>

        <Panel title="meu gasto" axis={AXIS_COPY[myExpense.axis]}>
          <Line label="gasto total" value={formatCents(myExpense.totalCents)} />
          <Line label="parte dos outros" value={formatSignedCents(-myExpense.othersCents)} />
          <Line label="meu gasto" value={formatCents(myExpense.myCents)} strong />
        </Panel>

        <Panel title="faturas do mês" axis={AXIS_COPY[bills.axis]}>
          <Line label="vencem no mês" value={formatCents(bills.dueCents)} />
          <Line label="já pago" value={formatCents(bills.paidCents)} />
          <Line label="falta pagar" value={formatCents(bills.remainingCents)} strong />
          {bills.items.length > 0 && (
            <ul className="mt-2 space-y-1 border-t border-line pt-2 text-sm">
              {bills.items.map((bill) => (
                <li key={bill.cardId} className="flex items-baseline justify-between gap-3">
                  <Link
                    to={`/cartoes/${bill.cardId}/${bill.dueDate.slice(0, 7)}`}
                    className="min-w-0 truncate underline-offset-4 hover:underline"
                  >
                    {bill.cardName}{' '}
                    <span className="text-ink-muted">vence {formatShortDate(bill.dueDate)}</span>
                  </Link>
                  <span className="shrink-0 tabular-nums">{formatCents(bill.totalCents)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="fora do cartão" axis={AXIS_COPY[otherExpenses.axis]}>
          <Line label="já saiu" value={formatCents(otherExpenses.spentCents)} />
          <Line label="ainda vai sair" value={formatCents(otherExpenses.expectedCents)} />
        </Panel>

        <Panel title="pessoas" axis="o que vence no mês, e o que entrou delas no mês">
          <Line label="vence no mês" value={formatCents(people.expectedCents)} />
          <Line label="recebido no mês" value={formatCents(people.receivedCents)} />
          <Line label="falta receber no mês" value={formatCents(peopleLeft)} strong />
          <Line
            label={`falta receber, ${AXIS_COPY.LIFETIME}`}
            value={formatCents(people.outstandingCents)}
          />
        </Panel>
        {hasLoans && (
          <Panel title="empréstimos" axis="as parcelas que vencem no mês e o que voltou no mês">
            <Line label="parcelas do mês" value={formatCents(loans.expectedCents)} />
            <Line label="recebido no mês" value={formatCents(loans.receivedCents)} />
            <Line
              label="falta receber no mês"
              value={formatCents(Math.max(0, loans.expectedCents - loans.receivedCents))}
              strong
            />
            {loans.lentCents > 0 && (
              <Line label="emprestado no mês" value={formatSignedCents(-loans.lentCents)} />
            )}
          </Panel>
        )}
      </div>

      <section aria-label="gasto por categoria" className="space-y-3">
        <div>
          <h3 className="font-bold">para onde foi o meu gasto</h3>
          <p className="text-xs text-ink-muted">{AXIS_COPY[categories.axis]}</p>
        </div>
        {categories.items.length === 0 ? (
          <p className="text-sm text-ink-muted">nenhum gasto no mês.</p>
        ) : (
          <ul className="space-y-2">
            {categories.items.map((item) => (
              <li key={item.categoryId ?? 'none'} className="space-y-1">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span>{item.name}</span>
                  <span className="tabular-nums">{formatCents(item.cents)}</span>
                </div>
                <div className="h-2 rounded-full bg-raised">
                  <div
                    className="h-2 rounded-full bg-ink"
                    style={{
                      width: `${Math.max(2, (Math.max(0, item.cents) / biggest) * 100)}%`,
                      backgroundColor: item.color ?? undefined,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {summary.recurrences.length > 0 && (
        <section aria-label="recorrentes do mês" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-bold">recorrentes do mês</h3>
            <Link to="/recorrentes" className="text-sm font-semibold underline underline-offset-4">
              ver todas
            </Link>
          </div>
          <ul className="divide-y divide-line rounded-card border border-line bg-surface">
            {summary.recurrences.map((item) => {
              const label = occurrenceLabel(item.occurrence, item.kind);
              return (
                <li
                  key={item.recurrenceId}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{item.name}</span>
                    <Badge tone={label.tone}>{label.text}</Badge>
                  </span>
                  <span
                    className={clsx(
                      'shrink-0 tabular-nums',
                      item.kind === 'INCOME' && 'text-positive',
                    )}
                  >
                    {formatSignedCents(
                      item.kind === 'INCOME'
                        ? item.occurrence.amountCents
                        : -item.occurrence.amountCents,
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

/** O resumo de um mês: receita, gasto, faturas, pessoas e a sobra realizada × projetada. */
export function MonthSummary() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('mes');
  const month = requested && MONTH.test(requested) ? requested : toCivilDate().slice(0, 7);
  const summary = useMonthSummary(month);
  const goTo = (target: string): void => setParams({ mes: target }, { replace: true });

  return (
    <section aria-label="resumo do mês" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-extrabold tracking-tight">{formatMonth(month)}</h2>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="mês anterior"
            onClick={() => goTo(shiftMonth(month, -1))}
            className="size-10 rounded-full border border-line font-bold hover:bg-raised"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="próximo mês"
            onClick={() => goTo(shiftMonth(month, 1))}
            className="size-10 rounded-full border border-line font-bold hover:bg-raised"
          >
            ›
          </button>
        </div>
      </div>
      {summary.isPending && <p className="text-ink-muted">Carregando o resumo…</p>}
      {summary.isError && <Alert>Não foi possível carregar o resumo do mês.</Alert>}
      {summary.data && <SummaryBody summary={summary.data} />}
    </section>
  );
}
