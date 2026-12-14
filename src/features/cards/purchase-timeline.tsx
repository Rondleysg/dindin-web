import { clsx } from 'clsx';
import { formatFullDate, formatShortMonth } from '@shared/lib/format';
import { type IPurchase } from './cards-api';
import { Money } from '@shared/ui/money';

/** As parcelas de uma compra: em que fatura caiu cada uma, e as que ainda vão cair. */
export function PurchaseTimeline({
  purchase,
  currentMonth,
  currentYear,
}: {
  readonly purchase: IPurchase;
  readonly currentMonth: string;
  readonly currentYear: string;
}) {
  const first = purchase.installments[0]?.number ?? 1;
  return (
    <div className="space-y-2 rounded-field bg-raised p-4 text-sm">
      <p className="text-ink-muted">
        {purchase.purchaseDate
          ? `compra de ${formatFullDate(`${purchase.purchaseDate}T15:00:00Z`)} `
          : ''}
        em {purchase.totalInstallments} parcelas · total estimado{' '}
        <span className="font-semibold text-ink">
          <Money cents={Math.abs(purchase.estimatedTotalCents)} />
        </span>
      </p>
      {purchase.isRefunded && (
        <p className="text-ink-muted">tem um estorno: as parcelas que faltam não devem vir.</p>
      )}
      {first > 1 && (
        <p className="text-ink-muted">
          {first === 2 ? 'a 1ª parcela é' : `as parcelas de 1 a ${first - 1} são`} de antes do
          histórico.
        </p>
      )}
      <ol aria-label={`parcelas de ${purchase.description}`} className="flex flex-wrap gap-1.5">
        {purchase.installments.map((installment) => (
          <li
            key={installment.number}
            className={clsx(
              'rounded-full px-2.5 py-1 text-xs tabular-nums',
              installment.kind === 'PROJECTED'
                ? 'border border-dashed border-line text-ink-muted'
                : 'bg-surface',
              installment.month === currentMonth && 'ring-2 ring-brand',
            )}
          >
            {installment.number}/{purchase.totalInstallments}
            {installment.month && ` · ${formatShortMonth(installment.month, currentYear)}`}
            {installment.kind === 'PROJECTED' && ' · projetada'}
          </li>
        ))}
      </ol>
    </div>
  );
}
