import { Link } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { formatShortDate } from '@shared/lib/format';
import { type IMonthSummary } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { DURATION, EASE_OUT } from '@shared/ui/motion/presets';
import { Money } from '@shared/ui/money';

/** As faturas que vencem no mês: cada uma com a barra do que já foi pago. */
export function BillsCard({ bills }: { readonly bills: IMonthSummary['bills'] }) {
  const reduce = useReducedMotion();
  return (
    <Panel title="faturas do mês" axis="pela fatura que vence no mês">
      <div>
        <p className="text-2xl font-extrabold whitespace-nowrap tabular-nums">
          <Money cents={bills.remainingCents} />
        </p>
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
              <li key={bill.cardId} className="space-y-1.5">
                <div className="flex items-start justify-between gap-3 text-sm">
                  <Link
                    to={`/cartoes/${bill.cardId}/${bill.dueDate.slice(0, 7)}`}
                    className="min-w-0 underline-offset-4 hover:underline"
                  >
                    <span className="block truncate font-semibold">{bill.cardName}</span>
                    <span className="block text-xs text-ink-muted">
                      vence {formatShortDate(bill.dueDate)}
                    </span>
                  </Link>
                  <span className="shrink-0 tabular-nums">
                    <Money cents={bill.totalCents} />
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={`${Math.round(fraction * 100)}% pago`}
                  className="h-2 overflow-hidden rounded-full bg-raised"
                >
                  {fraction > 0 && (
                    <motion.div
                      className="h-full origin-left rounded-full bg-positive"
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
