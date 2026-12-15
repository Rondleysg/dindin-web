import { MonthAgenda } from '@shared/ui/charts';
import { WarningIcon } from '@shared/ui/icons';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { agendaConclusion, expenseConclusion, incomeConclusion } from './conclusions';
import { type IAgendaTotals, type IMonthAgenda } from './month-agenda';
import { type IRecurrenceKind } from './recurrences-api';

const CARD_COPY: Record<
  IRecurrenceKind,
  {
    readonly title: string;
    readonly done: string;
    readonly meter: string;
    readonly conclusion: (totals: IAgendaTotals) => string;
  }
> = {
  EXPENSE: {
    title: 'assinaturas',
    done: 'já cobrados',
    meter: 'assinaturas já cobradas',
    conclusion: expenseConclusion,
  },
  INCOME: {
    title: 'receitas',
    done: 'já recebidos',
    meter: 'receitas já recebidas',
    conclusion: incomeConclusion,
  },
};

/** O fixo de um tipo no mês: o total, a barra do que já caiu e o que falta. */
export function FixedMonthCard({
  kind,
  totals,
  registered,
}: {
  readonly kind: IRecurrenceKind;
  readonly totals: IAgendaTotals;
  /** Quantas recorrentes deste tipo existem, contando as que não caem neste mês. */
  readonly registered: number;
}) {
  const copy = CARD_COPY[kind];
  return (
    <Panel
      title={copy.title}
      label={`${copy.title} do mês`}
      conclusion={copy.conclusion(totals)}
      axis="neste mês"
    >
      {totals.count === 0 ? (
        <p className="text-sm text-ink-muted">
          {registered > 0
            ? `as ${copy.title} cadastradas não caem neste mês.`
            : `cadastre na seção ${copy.title}, mais abaixo.`}
        </p>
      ) : (
        <div className="space-y-3">
          <Money cents={totals.totalCents} size="kpi" animate className="block whitespace-nowrap" />
          <Meter value={totals.doneCents} max={totals.totalCents} label={copy.meter} />
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
            <span className="whitespace-nowrap">
              <Money cents={totals.doneCents} className="font-semibold text-ink" /> {copy.done}
            </span>
            {totals.pendingCents > 0 && (
              <span className="whitespace-nowrap">
                · falta <Money cents={totals.pendingCents} className="font-semibold text-ink" />
              </span>
            )}
            {totals.lateCount > 0 && (
              <span className="flex items-center gap-1 font-semibold whitespace-nowrap text-bad">
                · <WarningIcon className="size-3.5" strokeWidth={2.4} />
                {totals.lateCount === 1 ? '1 atrasada' : `${totals.lateCount} atrasadas`}
              </span>
            )}
          </p>
        </div>
      )}
    </Panel>
  );
}

/** A agenda do mês: o dia de cada conta fixa, o que já caiu e o que falta. */
export function AgendaCard({
  agenda,
  today,
}: {
  readonly agenda: IMonthAgenda;
  readonly today: string;
}) {
  const { formatCents } = useMoneyFormat();
  if (agenda.items.length === 0) return null;
  return (
    <Panel
      title="o mês"
      conclusion={agendaConclusion(agenda, formatCents)}
      axis="o dia de cada conta fixa, neste mês"
    >
      <MonthAgenda
        month={agenda.month}
        today={today}
        format={formatCents}
        label="o dia de cada conta fixa"
        marks={agenda.items.map((item) => ({
          key: item.key,
          day: item.day,
          kind: item.kind === 'INCOME' ? 'in' : 'out',
          status: item.status,
          label: item.name,
          cents: item.cents,
        }))}
      />
    </Panel>
  );
}
