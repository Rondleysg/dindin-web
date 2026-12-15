import { Link } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { formatRelativeDay, formatShortDate, toCivilDate } from '@shared/lib/format';
import { type IMonthSummary, type ISummaryBill } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { Money } from '@shared/ui/money';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { billsConclusion } from './conclusions';

/** Até quantos dias antes o vencimento pede atenção. */
const SOON_DAYS = 5;

/** O estado de uma fatura, em etiqueta: paga, atrasada, vence logo ou só a data. */
function BillStatus({ bill, today }: { readonly bill: ISummaryBill; readonly today: string }) {
  if ((bill.paidCents ?? 0) >= bill.totalCents)
    return <StatusBadge status="good">paga</StatusBadge>;
  if (bill.dueDate < today) return <StatusBadge status="bad">atrasada</StatusBadge>;
  const days = Math.round(
    (Date.parse(`${bill.dueDate}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000,
  );
  if (days <= SOON_DAYS) {
    return (
      <StatusBadge status="attention">vence {formatRelativeDay(bill.dueDate, today)}</StatusBadge>
    );
  }
  return <span className="text-xs text-ink-muted">vence {formatShortDate(bill.dueDate)}</span>;
}

/** As faturas que vencem no mês: cada uma com a barra do que já foi pago. */
export function BillsCard({ bills }: { readonly bills: IMonthSummary['bills'] }) {
  const reduce = useReducedMotion();
  const { formatCents } = useMoneyFormat();
  const today = toCivilDate();
  return (
    <Panel
      title="faturas do mês"
      conclusion={billsConclusion(bills, formatCents)}
      axis="pela fatura que vence no mês"
    >
      <div>
        <Money cents={bills.remainingCents} size="card" className="whitespace-nowrap" />
        <p className="text-sm text-ink-muted">
          falta pagar, de{' '}
          <span className="whitespace-nowrap tabular-nums">
            <Money cents={bills.dueCents} />
          </span>
        </p>
      </div>
      {bills.items.length === 0 ? (
        <p className="text-sm text-ink-muted">nenhuma fatura vence neste mês.</p>
      ) : (
        <ul className="space-y-3">
          {bills.items.map((bill, index) => {
            const paid = bill.paidCents ?? 0;
            const fraction = bill.totalCents > 0 ? Math.min(1, paid / bill.totalCents) : 0;
            return (
              <li key={bill.cardId} className="space-y-2">
                <div className="flex items-start justify-between gap-3 text-sm">
                  <Link
                    to={`/cartoes/${bill.cardId}/${bill.dueDate.slice(0, 7)}`}
                    className="min-w-0 underline-offset-4 hover:underline"
                  >
                    <span className="block truncate font-semibold">{bill.cardName}</span>
                  </Link>
                  <span className="shrink-0 tabular-nums">
                    <Money cents={bill.totalCents} />
                  </span>
                </div>
                <BillStatus bill={bill} today={today} />
                <div
                  role="img"
                  aria-label={`${Math.round(fraction * 100)}% pago`}
                  className="h-2 overflow-hidden rounded-full bg-raised"
                >
                  {fraction > 0 && (
                    <motion.div
                      className="h-full origin-left rounded-full bg-good"
                      style={{ width: `${fraction * 100}%` }}
                      initial={reduce ? false : { scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{
                        duration: DURATION.bars,
                        delay: 0.2 + index * 0.08,
                        ease: EASE_OUT,
                      }}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
