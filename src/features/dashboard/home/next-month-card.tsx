import { Link } from 'react-router';
import { formatMonth, formatShortDate } from '@shared/lib/format';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { type INextMonth } from '../dashboard-api';
import { nextMonthConclusion } from './conclusions';

/** A partir de quanto do que entra o comprometido pede atenção. */
const THRESHOLDS = { attention: 0.8, bad: 1 };

/**
 * O mês que vem: quanto do que vai entrar já está comprometido. Nas faturas,
 * só a sua parte conta; a dos outros volta quando eles pagarem.
 */
export function NextMonthCard({
  next,
  className,
}: {
  readonly next: INextMonth;
  readonly className?: string;
}) {
  const { formatCents } = useMoneyFormat();
  const monthName = formatMonth(next.month).split(' ')[0]!;
  const inCents = next.incomeCents + next.loansCents;
  const othersCents = next.bills.reduce((total, b) => total + b.othersCents, 0);
  const percent = inCents > 0 ? Math.round((next.committedCents / inCents) * 100) : null;

  return (
    <Panel
      title={`${monthName}, o mês que vem`}
      label="o mês que vem"
      conclusion={nextMonthConclusion(next, formatCents)}
      axis="o que entra menos a sua parte das faturas e as contas fora do cartão"
      className={className}
    >
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <div>
            <p className="text-xs font-semibold text-ink-muted">já comprometido</p>
            <Money cents={next.committedCents} size="kpi" className="block whitespace-nowrap" />
            <p className="text-sm text-ink-muted">
              {percent === null ? (
                'sem receita prevista para o mês'
              ) : (
                <>
                  {percent}% de{' '}
                  <span className="whitespace-nowrap tabular-nums">
                    <Money cents={inCents} />
                  </span>{' '}
                  que entram
                </>
              )}
            </p>
          </div>
          <Meter
            value={next.committedCents}
            max={inCents}
            label={`do que entra em ${monthName}, comprometido`}
            thresholds={THRESHOLDS}
          />
          <p className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-ink-muted">{next.freeCents < 0 ? 'falta' : 'fica livre'}</span>
            <span className="font-bold tabular-nums">
              <Money
                cents={Math.abs(next.freeCents)}
                meaning={next.freeCents < 0 ? 'bad' : 'good'}
              />
            </span>
          </p>
        </div>
        <dl className="space-y-2 text-sm">
          <Row name="receita prevista" cents={next.incomeCents} sign="+" />
          {next.loansCents > 0 && (
            <Row name="parcelas de empréstimo" cents={next.loansCents} sign="+" />
          )}
          <Row name="sua parte das faturas" cents={next.myBillsCents} sign="−" />
          {next.bills.length > 0 && (
            <ul className="space-y-1 border-l-2 border-line pl-3 text-xs text-ink-muted">
              {next.bills.map((bill) => (
                <li key={bill.cardId} className="flex items-baseline justify-between gap-3">
                  <Link
                    to={`/cartoes/${bill.cardId}/${bill.dueDate.slice(0, 7)}`}
                    className="min-w-0 truncate underline-offset-4 hover:underline"
                  >
                    {bill.cardName}, vence {formatShortDate(bill.dueDate)}
                  </Link>
                  <span className="shrink-0 tabular-nums">
                    <Money cents={bill.myCents} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          {othersCents > 0 && (
            <p className="text-xs text-ink-muted">
              fora <Money cents={othersCents} /> das faturas, que são dos outros.
            </p>
          )}
          <Row name="contas fora do cartão" cents={next.otherExpensesCents} sign="−" />
        </dl>
      </div>
    </Panel>
  );
}

function Row({
  name,
  cents,
  sign,
}: {
  readonly name: string;
  readonly cents: number;
  readonly sign: '+' | '−';
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink-muted">{name}</dt>
      <dd className="font-semibold tabular-nums">
        {sign} <Money cents={cents} />
      </dd>
    </div>
  );
}
