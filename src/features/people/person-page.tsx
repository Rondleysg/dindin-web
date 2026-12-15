import { PartOf } from '@features/classification/part-of';
import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { balanceHistory } from './balance-history';
import { BalanceCard, ChargeCard, HistoryCard } from './person-overview';
import { Link, useParams } from 'react-router';
import { describeApiError } from '@shared/lib/describe-api-error';
import { centsToInput, formatShortDate, parseCents, plural, toCivilDate } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { LoanTile } from '@features/loans/loan-tile';
import { useLoans } from '@features/loans/use-loans';
import { type IPerson, type IScheduleEntry } from './people-api';
import { openingCentsOf } from './people-labels';
import { usePerson, useUpdatePerson } from './use-people';
import { useMonthParam } from '@shared/lib/use-month-param';
import { Money } from '@shared/ui/money';
import {
  EmptyState,
  ErrorState,
  Loading,
  SkeletonChart,
  SkeletonKpi,
  SkeletonList,
} from '@shared/ui/states';
import { StatusBadge } from '@shared/ui/status-badge';

/** Quantas partes a vencer aparecem antes do "ver as outras". */
const UPCOMING_SHOWN = 5;

function EntryRow({ entry }: { readonly entry: IScheduleEntry }) {
  return (
    <li className="flex items-start justify-between gap-3 px-5 py-3">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          <span className="truncate">{entry.description}</span>
          {entry.projected && <StatusBadge status="projected">previsto</StatusBadge>}
        </p>
        <p className="text-sm text-ink-muted">
          vence {formatShortDate(entry.dueDate)}
          {entry.installment && ` · parcela ${entry.installment.number}/${entry.installment.total}`}
        </p>
      </div>
      <p className="shrink-0 font-bold whitespace-nowrap tabular-nums">
        {entry.amountCents < 0 ? (
          <Money cents={entry.amountCents} signed meaning="good" />
        ) : (
          <Money cents={entry.amountCents} />
        )}
      </p>
    </li>
  );
}

/** Uma lista de partes, com o total no cabeçalho. Com `limit`, mostra as primeiras e um "ver as outras". */
function EntryList({
  label,
  entries,
  limit,
}: {
  readonly label: string;
  readonly entries: readonly IScheduleEntry[];
  readonly limit?: number;
}) {
  const [all, setAll] = useState(false);
  if (entries.length === 0) return null;
  const hidden = limit === undefined || all ? 0 : Math.max(0, entries.length - limit);
  const shown = hidden > 0 ? entries.slice(0, limit) : entries;
  const total = entries.reduce((sum, entry) => sum + entry.amountCents, 0);
  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h2 className="font-bold">{label}</h2>
        <p className="text-sm text-ink-muted tabular-nums">
          {plural(entries.length, 'parte', 'partes')} · <Money cents={total} />
        </p>
      </div>
      <ul
        aria-label={label}
        className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
      >
        {shown.map((entry) => (
          <EntryRow key={`${entry.key}-${entry.installment?.number ?? 0}`} entry={entry} />
        ))}
      </ul>
      {(hidden > 0 || all) && (
        <button
          type="button"
          aria-expanded={all}
          onClick={() => setAll(!all)}
          className="px-1 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
        >
          {all ? 'ver menos' : `ver ${hidden === 1 ? 'a outra' : `as outras ${hidden}`}`}
        </button>
      )}
    </section>
  );
}

function EditPerson({
  person,
  onClose,
}: {
  readonly person: IPerson;
  readonly onClose: () => void;
}) {
  const update = useUpdatePerson();
  const [name, setName] = useState(person.name);
  const [opening, setOpening] = useState(centsToInput(Math.abs(person.openingBalanceCents)));
  const [direction, setDirection] = useState<'THEY_OWE' | 'I_OWE'>(
    person.openingBalanceCents < 0 ? 'I_OWE' : 'THEY_OWE',
  );
  const [error, setError] = useState<string | null>(null);

  const save = async (): Promise<void> => {
    setError(null);
    if (opening.trim() !== '' && parseCents(opening) === null) {
      setError('Use um valor como 12,50.');
      return;
    }
    try {
      await update.mutateAsync({
        id: person.id,
        input: { name, openingBalanceCents: openingCentsOf(opening, direction) },
      });
      onClose();
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível salvar. Tente de novo.'));
    }
  };

  return (
    <form
      aria-label={`Editar ${person.name}`}
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-3 sm:grid-cols-3">
        <TextField label="Nome" value={name} onChange={(event) => setName(event.target.value)} />
        <TextField
          label="Saldo na data de início"
          inputMode="decimal"
          placeholder="0,00"
          value={opening}
          onChange={(event) => setOpening(event.target.value)}
        />
        <SelectField
          label="Quem deve"
          value={direction}
          onChange={(event) => setDirection(event.target.value as 'THEY_OWE' | 'I_OWE')}
          options={[
            { value: 'THEY_OWE', label: 'a pessoa me deve' },
            { value: 'I_OWE', label: 'eu devo à pessoa' },
          ]}
        />
      </div>
      <div className="flex gap-2">
        <Button type="submit" variant="dark" className="h-10" loading={update.isPending}>
          salvar
        </Button>
        <Button variant="ghost" className="h-10" onClick={onClose}>
          cancelar
        </Button>
      </div>
    </form>
  );
}

export function PersonPage() {
  const reduce = useReducedMotion();
  const { personId = '' } = useParams();
  const { month, shift } = useMonthParam();
  const detail = usePerson(personId, month);
  const loans = useLoans(personId);
  const update = useUpdatePerson();
  const [editing, setEditing] = useState(false);
  const [archiveError, setArchiveError] = useState<string | null>(null);
  const today = toCivilDate();
  const data = detail.data;

  const archive = async (archived: boolean): Promise<void> => {
    setArchiveError(null);
    try {
      await update.mutateAsync({ id: personId, input: { archived } });
    } catch (caught) {
      setArchiveError(describeApiError(caught, 'Não foi possível arquivar. Tente de novo.'));
    }
  };

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link to="/pessoas" className="text-sm font-semibold text-ink-muted hover:text-ink">
          ← pessoas
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="flex items-center gap-3 text-3xl font-extrabold tracking-tight">
            {data?.person.name ?? 'pessoa'}
            {data?.person.archived && <Badge>arquivada</Badge>}
          </h1>
          {data && (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="ghost"
                className="h-10"
                aria-expanded={editing}
                onClick={() => setEditing(!editing)}
              >
                editar
              </Button>
              <Button
                variant="ghost"
                className="h-10"
                loading={update.isPending}
                onClick={() => void archive(!data.person.archived)}
              >
                {data.person.archived ? 'desarquivar' : 'arquivar'}
              </Button>
            </div>
          )}
        </div>
      </div>
      {archiveError && <Alert>{archiveError}</Alert>}
      {data && editing && <EditPerson person={data.person} onClose={() => setEditing(false)} />}

      {detail.isPending && (
        <Loading label="carregando a pessoa">
          <div className="grid gap-4 lg:grid-cols-2">
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
          <SkeletonChart />
          <SkeletonList rows={4} />
        </Loading>
      )}
      {detail.isError && (
        <ErrorState title="Não foi possível carregar esta pessoa." onRetry={detail.refetch} />
      )}
      {data && (
        <>
          <motion.div
            variants={FIRST_LOAD}
            initial={reduce ? false : 'hidden'}
            animate="shown"
            className="space-y-4"
          >
            <div className="grid gap-4 lg:grid-cols-2">
              <BalanceCard detail={data} />
              <ChargeCard person={data.person} onShift={shift} />
            </div>
            <HistoryCard
              name={data.person.name}
              history={balanceHistory(data, today)}
              today={today}
            />
          </motion.div>

          {(loans.data?.length ?? 0) > 0 && (
            <section className="space-y-2">
              <h2 className="font-bold">empréstimos</h2>
              <ul aria-label="empréstimos" className="grid gap-3 lg:grid-cols-2">
                {loans.data!.map((loan) => (
                  <LoanTile key={loan.id} loan={loan} />
                ))}
              </ul>
            </section>
          )}

          {data.schedule.length === 0 && data.repayments.length === 0 && (
            <EmptyState
              title={
                <>
                  nada rateado ainda. no extrato ou na fatura, abra um gasto e escolha
                  &quot;ratear&quot;.
                </>
              }
            />
          )}
          <EntryList
            label="já venceu"
            entries={data.schedule.filter((entry) => entry.dueDate <= today)}
          />
          <EntryList
            label="a vencer"
            entries={data.schedule.filter((entry) => entry.dueDate > today)}
            limit={UPCOMING_SHOWN}
          />
          {data.repayments.length > 0 && (
            <section className="space-y-2">
              <h2 className="font-bold">recebimentos</h2>
              <ul
                aria-label="recebimentos"
                className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
              >
                {data.repayments.map((repayment) => (
                  <li key={repayment.movementId} className="flex justify-between gap-3 px-5 py-3">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{repayment.description}</span>
                      <span className="text-sm text-ink-muted">
                        {formatShortDate(repayment.date)}
                        {repayment.receivedCents != null && (
                          <PartOf cents={repayment.receivedCents} />
                        )}
                      </span>
                    </span>
                    <span className="shrink-0 font-bold whitespace-nowrap tabular-nums">
                      <Money cents={repayment.amountCents} meaning="good" />
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
