import { type ReactNode } from 'react';
import { Link } from 'react-router';
import { clsx } from 'clsx';
import { motion } from 'motion/react';
import { occurrenceLabel } from '@features/recurrences/recurrence-labels';
import { Badge } from '@shared/ui/badge';
import { type IDashboard, type ITimeAxis } from '../dashboard-api';
import { ENTER } from '@shared/ui/motion/presets';
import { unclassifiedIncomeLink } from './unclassified-income';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';

/** Em que data cada número foi contado, dito para quem lê. */
const AXIS_COPY: Record<ITimeAxis, string> = {
  MOVEMENT_DATE: 'pela data do lançamento',
  COMPETENCIA: 'pela fatura que vence no mês',
  CASH_DATE: 'pela data em que o dinheiro entrou',
  LIFETIME: 'de todos os meses',
};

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

/** O detalhe do mês, abaixo da dobra: cada conta com o seu eixo de tempo, e as recorrentes. */
export function MonthDetails({ summary }: { readonly summary: IDashboard }) {
  const { formatCents, formatSignedCents } = useMoneyFormat();
  const { income, myExpense, otherExpenses, people, loans, avoidableCosts } = summary;
  const hasLoans = loans.expectedCents + loans.receivedCents + loans.lentCents > 0;
  const peopleLeft = Math.max(0, people.expectedCents - people.receivedCents);
  const hasPeople = people.expectedCents + people.receivedCents + people.outstandingCents > 0;

  return (
    <motion.div variants={ENTER} className="space-y-6">
      {/* Sem pessoas nem empréstimos, os painéis que sobram ocupam a linha inteira. */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))]">
        <Panel title="receita" axis={AXIS_COPY[income.axis]}>
          <Line label="recebida" value={formatCents(income.receivedCents)} />
          <Line label="ainda esperada" value={formatCents(income.expectedCents)} />
          <Line
            label="total do mês"
            value={formatCents(income.receivedCents + income.expectedCents)}
            strong
          />
          {income.unclassifiedCount > 0 && (
            <div className="flex items-baseline justify-between gap-3 border-t border-line pt-2 text-sm">
              <dt>
                <Link
                  to={unclassifiedIncomeLink(summary.month)}
                  className="font-semibold underline underline-offset-4"
                >
                  {income.unclassifiedCount === 1
                    ? '1 entrada a classificar'
                    : `${income.unclassifiedCount} entradas a classificar`}
                </Link>
              </dt>
              <dd className="tabular-nums text-ink-muted">
                <Money cents={income.unclassifiedCents} />
              </dd>
            </div>
          )}
        </Panel>

        <Panel title="meu gasto" axis={AXIS_COPY[myExpense.axis]}>
          <Line label="gasto total" value={formatCents(myExpense.totalCents)} />
          <Line label="parte dos outros" value={formatSignedCents(-myExpense.othersCents)} />
          <Line label="meu gasto" value={formatCents(myExpense.myCents)} strong />
        </Panel>

        <Panel title="fora do cartão" axis={AXIS_COPY[otherExpenses.axis]}>
          <Line label="já saiu" value={formatCents(otherExpenses.spentCents)} />
          <Line label="ainda vai sair" value={formatCents(otherExpenses.expectedCents)} />
        </Panel>

        {hasPeople && (
          <Panel title="pessoas" axis="o que vence no mês, e o que entrou delas no mês">
            <Line label="vence no mês" value={formatCents(people.expectedCents)} />
            <Line label="recebido no mês" value={formatCents(people.receivedCents)} />
            <Line label="falta receber no mês" value={formatCents(peopleLeft)} strong />
            <Line
              label={`falta receber, ${AXIS_COPY.LIFETIME}`}
              value={formatCents(people.outstandingCents)}
            />
          </Panel>
        )}
        {avoidableCosts.periodCents > 0 && (
          <Panel title="dava para evitar" axis="pela data do lançamento">
            {avoidableCosts.items.map((item) => (
              <Line key={item.kind} label={item.name} value={formatCents(item.monthCents)} />
            ))}
            <Line label="no mês" value={formatCents(avoidableCosts.monthCents)} strong />
            <Line label="nos últimos 12 meses" value={formatCents(avoidableCosts.periodCents)} />
          </Panel>
        )}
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
                    <Money
                      cents={
                        item.kind === 'INCOME'
                          ? item.occurrence.amountCents
                          : -item.occurrence.amountCents
                      }
                      signed
                    />
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </motion.div>
  );
}
