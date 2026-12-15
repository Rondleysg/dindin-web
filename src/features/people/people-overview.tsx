import { Link } from 'react-router';
import { type ILoan } from '@features/loans/loans-api';
import { RankBars } from '@shared/ui/charts';
import { WarningIcon } from '@shared/ui/icons';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { creditLine, rankingConclusion, toReceiveConclusion } from './conclusions';
import { openLoansByPerson } from './open-loans';
import { type IPerson } from './people-api';

/** O herói: o que falta receber de todos, com o vencido e o que vai vencer. */
export function ToReceiveCard({ people }: { readonly people: readonly IPerson[] }) {
  const { formatCents } = useMoneyFormat();
  const sum = (pick: (person: IPerson) => number) =>
    people.reduce((total, person) => total + pick(person), 0);
  const toReceive = sum((person) => Math.max(0, person.balance.outstandingCents));
  const overdue = sum((person) => person.balance.overdueCents);
  const upcoming = sum((person) => Math.max(0, person.balance.upcomingCents));
  const credit = creditLine(people, formatCents);
  return (
    <Panel title="a receber" conclusion={toReceiveConclusion(people, formatCents)} tone="brand">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <Money cents={toReceive} size="hero" animate className="block whitespace-nowrap" />
        <dl className="flex flex-wrap gap-x-8 gap-y-2">
          <div>
            <dt className="text-sm font-semibold opacity-75">já vencido</dt>
            <dd className="flex items-center gap-1.5 text-2xl font-extrabold tracking-tight tabular-nums">
              {overdue > 0 && <WarningIcon className="size-5 shrink-0" strokeWidth={2.2} />}
              <Money cents={overdue} size="kpi" className="whitespace-nowrap" />
            </dd>
          </div>
          <div>
            <dt className="text-sm font-semibold opacity-75">a vencer</dt>
            <dd className="text-2xl font-extrabold tracking-tight tabular-nums">
              <Money cents={upcoming} size="kpi" className="whitespace-nowrap" />
            </dd>
          </div>
        </dl>
      </div>
      {credit && <p className="text-sm font-medium">{credit}</p>}
    </Panel>
  );
}

/**
 * Quem te deve: do maior saldo para o menor, com o vencido marcado. Quem está
 * em dia ou tem crédito vai para o fim, sem barra. O empréstimo aberto aparece
 * embaixo do nome, sem entrar no saldo.
 */
export function WhoOwesCard({
  people,
  loans,
}: {
  readonly people: readonly IPerson[];
  readonly loans: readonly ILoan[];
}) {
  const { formatCents } = useMoneyFormat();
  const openLoans = openLoansByPerson(loans);
  return (
    <Panel title="quem te deve" conclusion={rankingConclusion(people)} axis="o saldo de agora">
      <RankBars
        label="quem te deve"
        format={formatCents}
        barClassName="bg-series-1"
        items={people.map((person) => {
          const { outstandingCents, overdueCents, upcomingCents } = person.balance;
          const loan = openLoans.get(person.id);
          const hints = [
            upcomingCents > 0 && (
              <span key="upcoming" className="whitespace-nowrap">
                a vencer <Money cents={upcomingCents} />
              </span>
            ),
            loan && (
              <Link
                key="loan"
                to={loan.to}
                className="whitespace-nowrap underline underline-offset-4 hover:text-ink"
              >
                + <Money cents={loan.cents} /> de empréstimo
              </Link>
            ),
          ].filter(Boolean);
          return {
            key: person.id,
            label: person.name,
            to: `/pessoas/${person.id}`,
            cents: Math.max(0, outstandingCents),
            hint:
              hints.length > 0 ? (
                <>
                  {hints.map((hint, index) => (
                    <span key={index}>
                      {index > 0 && ' · '}
                      {hint}
                    </span>
                  ))}
                </>
              ) : undefined,
            status:
              overdueCents > 0
                ? {
                    status: 'bad' as const,
                    text: (
                      <>
                        vencido <Money cents={overdueCents} />
                      </>
                    ),
                  }
                : undefined,
            value:
              outstandingCents === 0 ? (
                <span className="text-ink-muted">em dia</span>
              ) : outstandingCents < 0 ? (
                <span className="text-good">
                  crédito de <Money cents={-outstandingCents} />
                </span>
              ) : undefined,
          };
        })}
      />
    </Panel>
  );
}
