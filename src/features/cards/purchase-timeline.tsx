import { formatFullDate, formatShortMonth, toCivilDate } from '@shared/lib/format';
import { InstallmentTrack, type ITrackItem } from '@shared/ui/charts';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { type IPurchase } from './cards-api';

/**
 * As parcelas de uma compra na trilha do kit: as já lançadas cheias, as que
 * ainda vão cair tracejadas, e a da fatura na tela com um anel. A fatura vence
 * no mês dela, então a parcela "vence" por volta do dia 10 desse mês: é o que
 * põe o "hoje" no lugar certo.
 */
export function PurchaseTimeline({
  purchase,
  currentMonth,
  currentYear,
}: {
  readonly purchase: IPurchase;
  readonly currentMonth: string;
  readonly currentYear: string;
}) {
  const { formatCents } = useMoneyFormat();
  const first = purchase.installments[0]?.number ?? 1;
  const items: ITrackItem[] = purchase.installments.flatMap((installment) =>
    installment.month
      ? [
          {
            key: String(installment.number),
            label: `${installment.number}/${purchase.totalInstallments}`,
            date: `${installment.month}-10`,
            dateLabel: formatShortMonth(installment.month, currentYear),
            cents: Math.abs(installment.amountCents),
            paidCents: 0,
            status: installment.kind === 'REAL' ? 'PAID' : 'PENDING',
          },
        ]
      : [],
  );
  const current = purchase.installments.find((i) => i.month === currentMonth);
  return (
    <div className="space-y-3 rounded-field bg-raised p-4 text-sm">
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
      <InstallmentTrack
        items={items}
        today={toCivilDate()}
        format={formatCents}
        label={`parcelas de ${purchase.description}`}
        words={{ PAID: 'lançada', PENDING: 'projetada' }}
        current={current ? String(current.number) : undefined}
      />
    </div>
  );
}
