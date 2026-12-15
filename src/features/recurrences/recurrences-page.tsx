import { useState } from 'react';
import { toCivilDate } from '@shared/lib/format';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { motion, useReducedMotion } from 'motion/react';
import { monthAgenda } from './month-agenda';
import { AgendaCard, FixedMonthCard } from './recurrences-overview';
import { KIND_COPY } from './recurrence-labels';
import { RecurrenceForm } from './recurrence-form';
import { isEnded } from './recurrence-history';
import { RecurrenceTile } from './recurrence-tile';
import { type IRecurrence, type IRecurrenceKind } from './recurrences-api';
import { useRecurrences } from './use-recurrences';
import {
  EmptyState,
  ErrorState,
  Loading,
  SkeletonChart,
  SkeletonKpi,
  SkeletonList,
} from '@shared/ui/states';

const KINDS: readonly IRecurrenceKind[] = ['EXPENSE', 'INCOME'];

/** Uma seção por tipo: as ativas, as encerradas recolhidas e o formulário de criar. */
function KindSection({
  kind,
  recurrences,
  currentMonth,
}: {
  readonly kind: IRecurrenceKind;
  readonly recurrences: readonly IRecurrence[];
  readonly currentMonth: string;
}) {
  const [showEnded, setShowEnded] = useState(false);
  const copy = KIND_COPY[kind];
  const visible = recurrences.filter((recurrence) => recurrence.kind === kind);
  const active = visible.filter((recurrence) => !isEnded(recurrence, currentMonth));
  const ended = visible.filter((recurrence) => isEnded(recurrence, currentMonth));
  const shown = showEnded ? [...active, ...ended] : active;
  return (
    <section aria-label={copy.tab} className="space-y-4">
      <h2 className="text-xl font-extrabold tracking-tight">{copy.tab}</h2>
      {visible.length === 0 ? (
        <EmptyState title={<>{copy.empty}</>} />
      ) : (
        shown.length > 0 && (
          <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {shown.map((recurrence) => (
              <RecurrenceTile key={recurrence.id} recurrence={recurrence} />
            ))}
          </ul>
        )
      )}
      {ended.length > 0 && (
        <button
          type="button"
          aria-expanded={showEnded}
          onClick={() => setShowEnded(!showEnded)}
          className="px-1 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          {showEnded
            ? 'esconder as encerradas'
            : ended.length === 1
              ? 'ver a encerrada'
              : `ver as ${ended.length} encerradas`}
        </button>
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
            <KindSection
              key={kind}
              kind={kind}
              recurrences={recurrences.data}
              currentMonth={today.slice(0, 7)}
            />
          ))}
        </>
      )}
    </section>
  );
}
