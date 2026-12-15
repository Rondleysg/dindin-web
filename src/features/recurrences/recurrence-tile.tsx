import { useState } from 'react';
import { accountLabel } from '@features/accounts/accounts-api';
import { useAccounts } from '@features/accounts/use-accounts';
import { useCategories } from '@features/classification/use-classification';
import { describeApiError } from '@shared/lib/describe-api-error';
import { formatShortMonth, toCivilDate } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { AmountHistory } from '@shared/ui/charts';
import { TrendUpIcon } from '@shared/ui/icons';
import { Money } from '@shared/ui/money';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { RecurrenceForm } from './recurrence-form';
import { amountHistoryOf, isEnded, lastRise } from './recurrence-history';
import { occurrenceLabel } from './recurrence-labels';
import { type IRecurrence } from './recurrences-api';
import { useDeleteRecurrence } from './use-recurrences';

/**
 * Uma recorrente: o valor, o selo do mês, as mini barras dos últimos meses
 * contra o esperado e o aviso quando a cobrança subiu. Editar abre o
 * formulário no lugar do card; excluir pede confirmação.
 */
export function RecurrenceTile({ recurrence }: { readonly recurrence: IRecurrence }) {
  const accounts = useAccounts();
  const categories = useCategories();
  const remove = useDeleteRecurrence();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { formatCents } = useMoneyFormat();
  const today = toCivilDate();
  const currentMonth = today.slice(0, 7);
  const current = recurrence.occurrences.find((occurrence) => occurrence.month === currentMonth);
  const account = accounts.data?.find((item) => item.id === recurrence.accountId);
  const category = categories.data?.find((item) => item.id === recurrence.categoryId);
  const otherShares = (recurrence.shares ?? []).filter((share) => share.personId !== null);
  const ended = isEnded(recurrence, currentMonth);
  const rise = ended ? null : lastRise(recurrence);

  const onDelete = async (): Promise<void> => {
    setError(null);
    try {
      await remove.mutateAsync(recurrence.id);
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível excluir. Tente de novo.'));
    }
  };

  if (editing) {
    return (
      <li>
        <RecurrenceForm
          kind={recurrence.kind}
          recurrence={recurrence}
          onDone={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li
      aria-label={recurrence.name}
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-bold">{recurrence.name}</p>
          <p className="text-sm text-ink-muted">
            todo dia {recurrence.dayOfMonth} · {account ? accountLabel(account) : 'qualquer conta'}
            {category && ` · ${category.name}`}
          </p>
        </div>
        <p className="shrink-0 text-right font-bold tabular-nums">
          <Money cents={recurrence.amountCents} />
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {ended ? (
          <Badge>encerrada</Badge>
        ) : (
          current && (
            <StatusBadge status={occurrenceLabel(current, recurrence.kind).status}>
              {occurrenceLabel(current, recurrence.kind).text}
            </StatusBadge>
          )
        )}
        {otherShares.length > 0 && <Badge tone="brand">rateio padrão</Badge>}
        <span className="text-xs text-ink-muted">trecho “{recurrence.contains}”</span>
      </div>

      {recurrence.occurrences.length > 0 && (
        <AmountHistory
          label={`${recurrence.name}, mês a mês`}
          months={amountHistoryOf(recurrence, today.slice(0, 4))}
          expectedCents={recurrence.amountCents}
          format={formatCents}
        />
      )}
      {rise && (
        <p className="flex items-center gap-1.5 text-sm font-semibold text-attention">
          <TrendUpIcon className="size-4 shrink-0" strokeWidth={2.4} />
          subiu para <Money cents={rise.cents} /> em{' '}
          {formatShortMonth(rise.month, today.slice(0, 4))}
        </p>
      )}

      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap gap-2">
        <Button variant="ghost" className="h-9 px-4" onClick={() => setEditing(true)}>
          editar
        </Button>
        {confirming ? (
          <>
            <Button
              variant="dark"
              className="h-9 px-4"
              loading={remove.isPending}
              onClick={() => void onDelete()}
            >
              excluir de vez
            </Button>
            <Button variant="ghost" className="h-9 px-4" onClick={() => setConfirming(false)}>
              manter
            </Button>
          </>
        ) : (
          <Button variant="ghost" className="h-9 px-4" onClick={() => setConfirming(true)}>
            excluir
          </Button>
        )}
      </div>
    </li>
  );
}
