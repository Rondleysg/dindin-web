import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { clsx } from 'clsx';
import { describeApiError } from '@shared/lib/describe-api-error';
import {
  centsToInput,
  formatFullDate,
  formatShortDate,
  parseCents,
  toCivilDate,
} from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { type ILoan } from '@features/loans/loans-api';
import { LoanTile } from '@features/loans/loan-tile';
import { useLoans } from '@features/loans/use-loans';
import { chargeMessage } from './charge-message';
import { type IPerson, type IPersonDetail, type IScheduleEntry } from './people-api';
import { openingCentsOf, outstandingLabel } from './people-labels';
import { usePerson, useUpdatePerson } from './use-people';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { EmptyState, ErrorState, Loading, SkeletonKpi, SkeletonList } from '@shared/ui/states';

function Stat({ label, cents, tone }: { label: string; cents: number; tone?: 'negative' }) {
  return (
    <div>
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <p
        className={clsx(
          'font-bold tabular-nums',
          tone === 'negative' && cents > 0 && 'text-negative',
        )}
      >
        <Money cents={cents} />
      </p>
    </div>
  );
}

function EntryRow({ entry }: { readonly entry: IScheduleEntry }) {
  const { formatCents } = useMoneyFormat();
  return (
    <li className="flex items-start justify-between gap-3 px-5 py-3">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          <span className="truncate">{entry.description}</span>
          {entry.projected && <Badge>projetada</Badge>}
        </p>
        <p className="text-sm text-ink-muted">
          vence {formatShortDate(entry.dueDate)}
          {entry.installment && ` · parcela ${entry.installment.number}/${entry.installment.total}`}
        </p>
      </div>
      <p
        className={clsx(
          'shrink-0 font-bold tabular-nums',
          entry.amountCents < 0 && 'text-positive',
        )}
      >
        {entry.amountCents < 0
          ? `− ${formatCents(-entry.amountCents)}`
          : formatCents(entry.amountCents)}
      </p>
    </li>
  );
}

function EntryList({
  label,
  entries,
}: {
  readonly label: string;
  readonly entries: readonly IScheduleEntry[];
}) {
  if (entries.length === 0) return null;
  return (
    <section className="space-y-2">
      <h2 className="font-bold">{label}</h2>
      <ul
        aria-label={label}
        className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
      >
        {entries.map((entry) => (
          <EntryRow key={`${entry.key}-${entry.installment?.number ?? 0}`} entry={entry} />
        ))}
      </ul>
    </section>
  );
}

function ChargeMessage({
  detail,
  today,
  loans,
}: {
  readonly detail: IPersonDetail;
  readonly today: string;
  readonly loans: readonly ILoan[];
}) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const { maskMoney } = useMoneyFormat();
  // Ocultar valores vale para a tela; o texto copiado vai com os valores de verdade.
  const text = chargeMessage(detail, today, loans);
  const shown = maskMoney(text);
  const copy = async (): Promise<void> => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
  };
  return (
    <div className="space-y-2">
      <Button variant="dark" className="h-10" aria-expanded={open} onClick={() => setOpen(!open)}>
        mensagem de cobrança
      </Button>
      {open && (
        <div className="space-y-2">
          <textarea
            readOnly
            aria-label="Mensagem de cobrança"
            value={shown}
            rows={Math.min(14, shown.split('\n').length + 1)}
            className="w-full rounded-field border border-line bg-surface p-4 text-sm"
          />
          <Button variant="ghost" className="h-10" onClick={() => void copy()}>
            {copied ? 'copiada' : 'copiar'}
          </Button>
        </div>
      )}
    </div>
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
  const { maskMoney } = useMoneyFormat();
  const { personId = '' } = useParams();
  const detail = usePerson(personId);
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
        <h1 className="flex items-center gap-3 text-3xl font-extrabold tracking-tight">
          {data?.person.name ?? 'pessoa'}
          {data?.person.archived && <Badge>arquivada</Badge>}
        </h1>
      </div>

      {detail.isPending && (
        <Loading label="carregando a pessoa">
          <SkeletonKpi />
          <SkeletonList rows={4} />
        </Loading>
      )}
      {detail.isError && (
        <ErrorState title="Não foi possível carregar esta pessoa." onRetry={detail.refetch} />
      )}
      {data && (
        <>
          <section
            aria-label="saldo"
            className="space-y-4 rounded-card border border-line bg-surface p-5"
          >
            <p className="text-4xl font-extrabold tracking-tight tabular-nums">
              {maskMoney(outstandingLabel(data.person.balance.outstandingCents))}
            </p>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <Stat label="vencido" cents={data.person.balance.overdueCents} tone="negative" />
              <Stat label="a vencer" cents={data.person.balance.upcomingCents} />
              <Stat label="já pagou" cents={data.person.balance.paidCents} />
              <Stat label="saldo inicial" cents={data.person.balance.openingCents} />
            </div>
            <p className="text-sm text-ink-muted">
              {data.startDate
                ? `contando a partir de ${formatFullDate(`${data.startDate}T15:00:00Z`)}.`
                : 'contando tudo: não há data de início.'}{' '}
              <Link to="/pessoas" className="font-semibold underline underline-offset-4">
                mudar
              </Link>
            </p>
          </section>

          <div className="flex flex-wrap items-start gap-2">
            <ChargeMessage detail={data} today={today} loans={loans.data ?? []} />
            <Button variant="ghost" className="h-10" onClick={() => setEditing(!editing)}>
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
          {archiveError && <Alert>{archiveError}</Alert>}
          {editing && <EditPerson person={data.person} onClose={() => setEditing(false)} />}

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
                      </span>
                    </span>
                    <span className="shrink-0 font-bold text-positive tabular-nums">
                      <Money cents={repayment.amountCents} />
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
