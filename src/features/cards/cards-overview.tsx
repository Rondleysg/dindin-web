import { daysBetween, formatShortDate, plural, toCivilDate } from '@shared/lib/format';
import { SegmentedBar } from '@shared/ui/charts';
import { AttentionIcon, WarningIcon } from '@shared/ui/icons';
import { KpiCard } from '@shared/ui/kpi-card';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { DUE_SOON_DAYS, LIMIT_THRESHOLDS } from './bill-labels';
import { type ICardTotals } from './card-totals';
import { dueIn, toPayConclusion } from './conclusions';

/** As fatias de cada cartão no amarelo: o mesmo tom, cada vez mais claro. */
const SHADES = ['bg-on-brand', 'bg-on-brand/65', 'bg-on-brand/40', 'bg-on-brand/20'] as const;

/** O destaque: o que ainda vai sair do bolso, e de qual cartão. */
export function ToPayCard({
  totals,
  className,
}: {
  readonly totals: ICardTotals;
  readonly className?: string;
}) {
  const { formatCents } = useMoneyFormat();
  const today = toCivilDate();
  // Até 4 fatias: do quarto cartão em diante, tudo vira "outros".
  const parts =
    totals.byCard.length <= SHADES.length
      ? totals.byCard
      : [
          ...totals.byCard.slice(0, SHADES.length - 1),
          {
            id: 'outros',
            label: 'outros',
            cents: totals.byCard
              .slice(SHADES.length - 1)
              .reduce((sum, part) => sum + part.cents, 0),
          },
        ];
  return (
    <Panel
      title="a pagar"
      conclusion={toPayConclusion(totals, formatCents, today)}
      tone="brand"
      className={className}
    >
      <Money cents={totals.toPayCents} size="hero" animate className="block whitespace-nowrap" />
      <p className="text-sm font-medium">
        <span className="whitespace-nowrap">
          <Money cents={totals.closedCents} /> em faturas fechadas
        </span>{' '}
        ·{' '}
        <span className="whitespace-nowrap">
          <Money cents={totals.openCents} /> nas abertas
        </span>
      </p>
      {parts.length > 1 && (
        <div className="mt-auto space-y-2 border-t border-on-brand/15 pt-4">
          <SegmentedBar
            label="a pagar, por cartão"
            className="bg-on-brand/10"
            segments={parts.map((part, index) => ({
              key: part.id,
              value: part.cents,
              className: SHADES[index] ?? 'bg-on-brand/20',
            }))}
          />
          <ul className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
            {parts.map((part, index) => (
              <li key={part.id} className="flex min-w-0 items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span aria-hidden className={`size-2 shrink-0 rounded-sm ${SHADES[index]}`} />
                  <span className="truncate">{part.label}</span>
                </span>
                <span className="font-semibold whitespace-nowrap tabular-nums">
                  <Money cents={part.cents} />
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}

function Pending({ children }: { readonly children: string }) {
  return (
    <span>
      <StatusBadge status="neutral">{children}</StatusBadge>
    </span>
  );
}

/** Os 4 números ao lado do destaque. */
export function CardKpis({ totals }: { readonly totals: ICardTotals }) {
  const today = toCivilDate();
  const used = totals.limitCents > 0 ? totals.usedCents / totals.limitCents : 0;
  const next = totals.next;
  const soon = next ? daysBetween(today, next.bill.dueDate) <= DUE_SOON_DAYS : false;
  return (
    <>
      <KpiCard
        label="limite usado"
        value={
          totals.limitCents > 0 ? (
            <div className="space-y-2">
              <Money
                cents={totals.usedCents}
                size="kpi"
                animate
                className="block whitespace-nowrap"
              />
              <Meter
                value={totals.usedCents}
                max={totals.limitCents}
                label="limite usado, somando os cartões"
                thresholds={LIMIT_THRESHOLDS}
              />
            </div>
          ) : (
            <Pending>o banco não informa</Pending>
          )
        }
        hint={
          totals.limitCents > 0 ? (
            <>
              {Math.round(used * 100)}% de <Money cents={totals.limitCents} />
              {totals.withoutLimit > 0 &&
                `, sem o limite de ${plural(totals.withoutLimit, 'cartão', 'cartões')}`}
            </>
          ) : undefined
        }
      />
      <KpiCard
        label="vence primeiro"
        value={
          next ? (
            <span className={soon ? 'flex items-center gap-2 text-attention' : undefined}>
              {soon && <AttentionIcon className="size-6 shrink-0" strokeWidth={2.2} />}
              <Money cents={next.cents} size="kpi" className="whitespace-nowrap" />
            </span>
          ) : (
            <Pending>nada a vencer</Pending>
          )
        }
        hint={next ? `${next.card.name} · ${dueIn(next.bill.dueDate, today)}` : undefined}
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
          totals.overdue.length > 0
            ? `em ${plural(new Set(totals.overdue.map((due) => due.card.id)).size, 'cartão', 'cartões')}`
            : undefined
        }
      />
      <KpiCard
        label="abertas"
        value={
          totals.openCloses ? (
            <Money cents={totals.openCents} size="kpi" className="whitespace-nowrap" />
          ) : (
            <Pending>nenhuma aberta</Pending>
          )
        }
        hint={
          totals.openCloses
            ? totals.openCloses.from === totals.openCloses.to
              ? `fecham ${formatShortDate(totals.openCloses.from)}`
              : `fecham entre ${formatShortDate(totals.openCloses.from)} e ${formatShortDate(totals.openCloses.to)}`
            : undefined
        }
      />
    </>
  );
}
