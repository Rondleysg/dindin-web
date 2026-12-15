import { useState } from 'react';
import { clsx } from 'clsx';
import { accountLabel } from '@features/accounts/accounts-api';
import { useAccounts } from '@features/accounts/use-accounts';
import { useCategories } from '@features/classification/use-classification';
import { describeApiError } from '@shared/lib/describe-api-error';
import { formatShortMonth, toCivilDate } from '@shared/lib/format';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { motion, useReducedMotion } from 'motion/react';
import { monthAgenda } from './month-agenda';
import { AgendaCard, FixedMonthCard } from './recurrences-overview';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { KIND_COPY, occurrenceLabel } from './recurrence-labels';
import { RecurrenceForm } from './recurrence-form';
import { type IRecurrence, type IRecurrenceKind } from './recurrences-api';
import { useDeleteRecurrence, useRecurrences } from './use-recurrences';
import { Money } from '@shared/ui/money';
import {
  EmptyState,
  ErrorState,
  Loading,
  SkeletonChart,
  SkeletonKpi,
  SkeletonList,
} from '@shared/ui/states';

const KINDS: readonly IRecurrenceKind[] = ['EXPENSE', 'INCOME'];

const DOT_TONES = {
  positive: 'bg-positive',
  negative: 'bg-negative',
  neutral: 'bg-line',
} as const;

function RecurrenceTile({ recurrence }: { readonly recurrence: IRecurrence }) {
  const accounts = useAccounts();
  const categories = useCategories();
  const remove = useDeleteRecurrence();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const today = toCivilDate();
  const currentMonth = today.slice(0, 7);
  const current = recurrence.occurrences.find((occurrence) => occurrence.month === currentMonth);
  const account = accounts.data?.find((item) => item.id === recurrence.accountId);
  const category = categories.data?.find((item) => item.id === recurrence.categoryId);
  const otherShares = (recurrence.shares ?? []).filter((share) => share.personId !== null);
  const ended = recurrence.endMonth !== null && recurrence.endMonth < currentMonth;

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
            <Badge tone={occurrenceLabel(current, recurrence.kind).tone}>
              {occurrenceLabel(current, recurrence.kind).text}
            </Badge>
          )
        )}
        {otherShares.length > 0 && <Badge tone="brand">rateio padrão</Badge>}
        <span className="text-xs text-ink-muted">trecho “{recurrence.contains}”</span>
      </div>

      {recurrence.occurrences.length > 0 && (
        <ol aria-label="últimos meses" className="flex flex-wrap gap-3">
          {recurrence.occurrences.map((occurrence) => {
            const label = occurrenceLabel(occurrence, recurrence.kind);
            return (
              <li
                key={occurrence.month}
                title={label.text}
                className="flex items-center gap-1.5 text-xs text-ink-muted"
              >
                <span aria-hidden className={clsx('size-2 rounded-full', DOT_TONES[label.tone])} />
                {formatShortMonth(occurrence.month, today.slice(0, 4))}
                <span className="sr-only">: {label.text}</span>
              </li>
            );
          })}
        </ol>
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

function KindSection({
  kind,
  recurrences,
}: {
  readonly kind: IRecurrenceKind;
  readonly recurrences: readonly IRecurrence[];
}) {
  const copy = KIND_COPY[kind];
  const visible = recurrences.filter((recurrence) => recurrence.kind === kind);
  return (
    <section aria-label={copy.tab} className="space-y-4">
      <h2 className="text-xl font-extrabold tracking-tight">{copy.tab}</h2>
      {visible.length === 0 ? (
        <EmptyState title={<>{copy.empty}</>} />
      ) : (
        <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {visible.map((recurrence) => (
            <RecurrenceTile key={recurrence.id} recurrence={recurrence} />
          ))}
        </ul>
      )}
      <RecurrenceForm kind={kind} />
    </section>
  );
}

export function RecurrencesPage() {
  const recurrences = useRecurrences();
  const reduce = useReducedMotion();
  const today = toCivilDate();
  const agenda = monthAgenda(recurrences.data ?? [], today);

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">recorrentes</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          o que cobra e o que entra todo mês. quando a cobrança chega, ela é reconhecida no extrato
          e sai da previsão; até lá, conta no resumo do mês e na fatura.
        </p>
      </div>

      {recurrences.isPending && (
        <Loading label="carregando as recorrentes">
          <div className="grid gap-4 md:grid-cols-2">
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
          <SkeletonChart />
          <SkeletonList rows={3} />
        </Loading>
      )}
      {recurrences.isError && (
        <ErrorState
          title="Não foi possível carregar as recorrentes."
          onRetry={recurrences.refetch}
        />
      )}
      {recurrences.isSuccess && (
        <>
          <motion.div
            variants={FIRST_LOAD}
            initial={reduce ? false : 'hidden'}
            animate="shown"
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <FixedMonthCard
                kind="EXPENSE"
                totals={agenda.expense}
                registered={recurrences.data.filter((item) => item.kind === 'EXPENSE').length}
              />
              <FixedMonthCard
                kind="INCOME"
                totals={agenda.income}
                registered={recurrences.data.filter((item) => item.kind === 'INCOME').length}
              />
            </div>
            <AgendaCard agenda={agenda} today={today} />
          </motion.div>
          {KINDS.map((kind) => (
            <KindSection key={kind} kind={kind} recurrences={recurrences.data} />
          ))}
        </>
      )}
    </section>
  );
}
