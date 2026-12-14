import { useState } from 'react';
import { Link } from 'react-router';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { describeApiError } from '@shared/lib/describe-api-error';
import { parseCents } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { type IPerson } from './people-api';
import { openingCentsOf, outstandingLabel } from './people-labels';
import { StartDateForm } from './start-date-form';
import { useCreatePerson, usePeople, useUpdatePerson } from './use-people';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { EmptyState, ErrorState, Loading, SkeletonKpi, SkeletonList } from '@shared/ui/states';

const personSchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome').max(40, 'Até 40 letras'),
  opening: z
    .string()
    .refine(
      (value) => value.trim() === '' || parseCents(value) !== null,
      'Use um valor como 12,50',
    ),
  direction: z.enum(['THEY_OWE', 'I_OWE']),
});
type IPersonForm = z.infer<typeof personSchema>;

function NewPersonForm() {
  const create = useCreatePerson();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IPersonForm>({
    resolver: zodResolver(personSchema),
    defaultValues: { name: '', opening: '', direction: 'THEY_OWE' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await create.mutateAsync({
        name: values.name,
        openingBalanceCents: openingCentsOf(values.opening, values.direction),
      });
      reset();
    } catch (error) {
      setSubmitError(describeApiError(error, 'Não foi possível criar. Tente de novo.'));
    }
  });

  return (
    <form
      noValidate
      aria-label="Nova pessoa"
      onSubmit={(event) => void onSubmit(event)}
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="font-bold">nova pessoa</h2>
      {submitError && <Alert>{submitError}</Alert>}
      <div className="grid gap-3 sm:grid-cols-3 sm:items-start">
        <TextField label="Nome" error={errors.name?.message} {...register('name')} />
        <TextField
          label="Saldo na data de início"
          inputMode="decimal"
          placeholder="0,00"
          error={errors.opening?.message}
          {...register('opening')}
        />
        <SelectField
          label="Quem deve"
          options={[
            { value: 'THEY_OWE', label: 'a pessoa me deve' },
            { value: 'I_OWE', label: 'eu devo à pessoa' },
          ]}
          {...register('direction')}
        />
      </div>
      <Button type="submit" variant="dark" className="h-10" loading={create.isPending}>
        criar
      </Button>
    </form>
  );
}

function PersonTile({ person }: { readonly person: IPerson }) {
  const { formatCents, maskMoney } = useMoneyFormat();
  const { balance } = person;
  return (
    <li>
      <Link
        to={`/pessoas/${person.id}`}
        className="flex items-center justify-between gap-3 rounded-card border border-line bg-surface p-5 transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus"
      >
        <span className="min-w-0">
          <span className="block truncate font-bold">{person.name}</span>
          <span className="mt-1 flex flex-wrap gap-1.5">
            {balance.overdueCents > 0 && (
              <Badge tone="negative">vencido {formatCents(balance.overdueCents)}</Badge>
            )}
            {balance.upcomingCents !== 0 && (
              <Badge>a vencer {formatCents(balance.upcomingCents)}</Badge>
            )}
          </span>
        </span>
        <span className="shrink-0 text-right font-bold tabular-nums">
          {maskMoney(outstandingLabel(balance.outstandingCents))}
        </span>
      </Link>
    </li>
  );
}

function ArchivedPeople({ people }: { readonly people: readonly IPerson[] }) {
  const update = useUpdatePerson();
  if (people.length === 0) return null;
  return (
    <section aria-label="arquivadas" className="space-y-2">
      <h2 className="text-sm font-semibold text-ink-muted">arquivadas</h2>
      <ul className="flex flex-wrap gap-2">
        {people.map((person) => (
          <li
            key={person.id}
            className="flex items-center gap-2 rounded-full border border-line px-3 py-1 text-sm"
          >
            {person.name}
            <button
              type="button"
              className="font-semibold underline underline-offset-4"
              onClick={() => update.mutate({ id: person.id, input: { archived: false } })}
            >
              desarquivar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PeoplePage() {
  const people = usePeople();
  const active = (people.data ?? []).filter((person) => !person.archived);
  const toReceive = active.reduce((sum, p) => sum + Math.max(0, p.balance.outstandingCents), 0);
  const overdue = active.reduce((sum, p) => sum + p.balance.overdueCents, 0);

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">pessoas</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          quem divide gasto com você. o saldo sai do rateio e do que a pessoa já pagou, e muda na
          hora em que o rateio muda.
        </p>
      </div>

      {people.isPending && (
        <Loading label="carregando as pessoas">
          <div className="grid gap-4 sm:grid-cols-2">
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
          <SkeletonList rows={4} />
        </Loading>
      )}
      {people.isError && (
        <ErrorState title="Não foi possível carregar as pessoas." onRetry={people.refetch} />
      )}
      {people.isSuccess && (
        <>
          <section
            aria-label="a receber"
            className="grid gap-4 rounded-card bg-brand p-6 text-on-brand sm:grid-cols-2"
          >
            <div>
              <p className="text-sm font-semibold">a receber</p>
              <p className="text-4xl font-extrabold tracking-tight tabular-nums">
                <Money cents={toReceive} />
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold">já vencido</p>
              <p className="text-4xl font-extrabold tracking-tight tabular-nums">
                <Money cents={overdue} />
              </p>
            </div>
          </section>

          {active.length === 0 ? (
            <EmptyState title={<>ninguém ainda. cadastre abaixo quem divide gasto com você.</>} />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {active.map((person) => (
                <PersonTile key={person.id} person={person} />
              ))}
            </ul>
          )}
          <NewPersonForm />
          <StartDateForm />
          <ArchivedPeople people={(people.data ?? []).filter((person) => person.archived)} />
        </>
      )}
    </section>
  );
}
