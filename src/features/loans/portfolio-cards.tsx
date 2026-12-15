import { formatShortMonth, plural, toCivilDate } from '@shared/lib/format';
import { PlanVsActualBars, RankBars, Ring } from '@shared/ui/charts';
import { WarningIcon } from '@shared/ui/icons';
import { KpiCard } from '@shared/ui/kpi-card';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import {
  byPersonConclusion,
  monthlyConclusion,
  periodConclusion,
  remainingConclusion,
} from './conclusions';
import { rateLabel } from './loan-labels';
import { type ILoanPeriodFlow, type ILoanPortfolio } from './loans-api';

type Totals = ILoanPortfolio['totals'];

/**
 * O destaque: o que ainda falta voltar, com o lucro dentro, e o anel de quanto
 * do combinado já voltou. Os perdidos ficam fora: o anel fala do que vem.
 */
export function RemainingCard({
  totals,
  className,
}: {
  readonly totals: Totals;
  readonly className?: string;
}) {
  const { formatCents } = useMoneyFormat();
  const combined = totals.receivedCents + totals.remainingCents;
  const back = combined > 0 ? totals.receivedCents / combined : 0;
  return (
    <Panel
      title="a receber"
      conclusion={remainingConclusion(totals, formatCents)}
      tone="brand"
      className={className}
    >
      {/* No celular, o anel desce para baixo do número em vez de apertá-lo. */}
      <div className="flex flex-1 flex-wrap items-center justify-between gap-6">
        <div className="min-w-0 space-y-3">
          <Money
            cents={totals.remainingCents}
            size="hero"
            animate
            className="block whitespace-nowrap"
          />
          <div className="space-y-0.5 text-sm font-medium">
            {totals.profitToReceiveCents > 0 && (
              <p>
                <span className="font-bold">
                  <Money cents={totals.profitToReceiveCents} />
                </span>{' '}
                de lucro nisso
              </p>
            )}
            <p className="opacity-80">
              já voltou <Money cents={totals.receivedCents} />
            </p>
          </div>
        </div>
        {combined > 0 && (
          <Ring
            fraction={back}
            size={136}
            thickness={13}
            projected
            label={`${Math.round(back * 100)}% do combinado já voltou`}
            className="stroke-on-brand"
            trackClassName="stroke-on-brand/30"
            delay={0.3}
          >
            <span>
              <span className="block text-2xl font-extrabold tabular-nums">
                {Math.round(back * 100)}%
              </span>
              <span className="block text-[0.65rem] font-semibold opacity-75">já voltou</span>
            </span>
          </Ring>
        )}
      </div>
    </Panel>
  );
}

/** Os 4 números ao lado do destaque: na rua, lucro, atrasado e taxa média. */
export function PortfolioKpis({ totals }: { readonly totals: Totals }) {
  return (
    <>
      <KpiCard
        label="na rua"
        cents={totals.capitalAtRiskCents}
        hint={plural(totals.activeLoansCount, 'ativo', 'ativos')}
      />
      <KpiCard
        label="lucro"
        cents={totals.realizedProfitCents}
        meaning={totals.realizedProfitCents > 0 ? 'good' : undefined}
        hint={
          totals.profitToReceiveCents > 0 ? (
            <>
              + <Money cents={totals.profitToReceiveCents} /> ainda por vir
            </>
          ) : undefined
        }
      />
      <KpiCard
        label="atrasado"
        value={
          totals.overdueCents > 0 ? (
            <span className="flex items-center gap-2 text-bad">
              <WarningIcon className="size-6 shrink-0" strokeWidth={2.2} />
              <Money cents={totals.overdueCents} size="kpi" className="whitespace-nowrap" />
            </span>
          ) : (
            <span>
              <StatusBadge status="good">nada atrasado</StatusBadge>
            </span>
          )
        }
        hint={
          totals.overdueLoansCount > 0
            ? `em ${plural(totals.overdueLoansCount, 'empréstimo', 'empréstimos')}`
            : undefined
        }
      />
      <KpiCard
        label="taxa média"
        value={
          <span className="text-[1.75rem] leading-tight font-extrabold tracking-tight whitespace-nowrap tabular-nums">
            {rateLabel(totals.averageMonthlyRatePercent)}
          </span>
        }
        hint={
          totals.lossCents > 0 ? (
            <span className="text-bad">
              <Money cents={totals.lossCents} /> perdido
            </span>
          ) : undefined
        }
      />
    </>
  );
}

/** Este mês ou esta semana: quanto do previsto já chegou. */
export function PeriodCard({
  title,
  flow,
}: {
  readonly title: string;
  readonly flow: ILoanPeriodFlow;
}) {
  const { formatCents } = useMoneyFormat();
  return (
    <Panel title={title} conclusion={periodConclusion(flow, formatCents)}>
      <Meter value={flow.receivedCents} max={flow.expectedCents} label={`recebido ${title}`} />
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-ink-muted">previsto</dt>
          <dd className="font-bold whitespace-nowrap tabular-nums">
            <Money cents={flow.expectedCents} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">recebido</dt>
          <dd className="font-bold whitespace-nowrap tabular-nums">
            <Money
              cents={flow.receivedCents}
              meaning={flow.receivedCents > 0 ? 'good' : undefined}
            />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">falta</dt>
          <dd className="font-bold whitespace-nowrap tabular-nums">
            <Money cents={flow.outstandingCents} />
          </dd>
        </div>
      </dl>
    </Panel>
  );
}

/** O mês a mês: o previsto contra o recebido, com os meses que vêm. */
export function MonthlyCard({ monthly }: { readonly monthly: ILoanPortfolio['monthly'] }) {
  const { formatCents } = useMoneyFormat();
  const current = toCivilDate().slice(0, 7);
  const year = current.slice(0, 4);
  return (
    <Panel
      title="mês a mês"
      conclusion={monthlyConclusion(monthly, current, formatCents)}
      axis="o que estava previsto para cada mês e o que chegou"
    >
      <PlanVsActualBars
        months={monthly.map((m) => ({
          key: m.month,
          label: formatShortMonth(m.month, year),
          planned: m.expectedCents,
          actual: m.receivedCents,
          details:
            m.month <= current && m.receivedProfitCents > 0
              ? [{ label: 'de lucro', cents: m.receivedProfitCents }]
              : undefined,
        }))}
        current={current}
        format={formatCents}
        label="previsto e recebido por mês"
      />
    </Panel>
  );
}

/** Por pessoa: quem tem mais a devolver, com o atraso marcado. */
export function ByPersonCard({ people }: { readonly people: ILoanPortfolio['byPerson'] }) {
  const { formatCents } = useMoneyFormat();
  return (
    <Panel
      title="por pessoa"
      conclusion={byPersonConclusion(people, formatCents)}
      axis="o que falta cada um devolver"
    >
      <RankBars
        label="por pessoa"
        format={formatCents}
        items={people.map((person) => ({
          key: person.personId,
          label: person.personName,
          cents: person.remainingCents,
          hint: (
            <>
              {plural(person.activeLoansCount, 'ativo', 'ativos')} · lucro{' '}
              <Money cents={person.realizedProfitCents} />
            </>
          ),
          status:
            person.overdueCents > 0
              ? {
                  status: 'bad' as const,
                  text: (
                    <>
                      <Money cents={person.overdueCents} /> atrasado
                    </>
                  ),
                }
              : undefined,
        }))}
      />
    </Panel>
  );
}
