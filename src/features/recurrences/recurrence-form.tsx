import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { accountLabel } from '@features/accounts/accounts-api';
import { useAccounts } from '@features/accounts/use-accounts';
import { useCategories } from '@features/classification/use-classification';
import { type IShare } from '@features/people/people-api';
import { usePeople } from '@features/people/use-people';
import { describeApiError } from '@shared/lib/describe-api-error';
import { centsToInput, parseCents } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { KIND_COPY } from './recurrence-labels';
import { type IRecurrence, type IRecurrenceInput, type IRecurrenceKind } from './recurrences-api';
import { useCreateRecurrence, useUpdateRecurrence } from './use-recurrences';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';

const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/;
const optionalMonth = z
  .string()
  .refine((value) => value === '' || MONTH.test(value), 'Use o mês como 2026-12');

/** Um número inteiro digitado num campo de texto, entre `min` e `max`. */
function wholeNumber(min: number, max: number, message: string) {
  return z
    .string()
    .trim()
    .refine((value) => /^\d+$/.test(value) && Number(value) >= min && Number(value) <= max, message)
    .transform(Number);
}

const recurrenceSchema = z
  .object({
    name: z.string().trim().min(1, 'Dê um nome').max(60, 'Até 60 letras'),
    amount: z.string().refine((value) => parseCents(value) !== null, 'Use um valor como 12,50'),
    day: wholeNumber(1, 31, 'Dia de 1 a 31'),
    accountId: z.string(),
    contains: z
      .string()
      .trim()
      .min(3, 'Use pelo menos 3 letras da descrição')
      .max(80, 'Até 80 letras'),
    tolerance: wholeNumber(0, 100, 'De 0 a 100'),
    categoryId: z.string(),
    startMonth: optionalMonth,
    endMonth: optionalMonth,
  })
  .refine((values) => !values.endMonth || values.endMonth >= values.startMonth, {
    path: ['endMonth'],
    message: 'O fim vem depois do início',
  });
type IRecurrenceForm = z.input<typeof recurrenceSchema>;
type IRecurrenceValues = z.output<typeof recurrenceSchema>;

/** Um campo vazio vale zero; o que não é valor vale `null`. */
function centsOf(text: string): number | null {
  return text.trim() === '' ? 0 : parseCents(text);
}

function defaultsOf(recurrence: IRecurrence | null): IRecurrenceForm {
  return {
    name: recurrence?.name ?? '',
    amount: recurrence ? centsToInput(recurrence.amountCents) : '',
    day: recurrence ? String(recurrence.dayOfMonth) : '',
    accountId: recurrence?.accountId ?? '',
    contains: recurrence?.contains ?? '',
    tolerance: String(recurrence?.tolerancePercent ?? 15),
    categoryId: recurrence?.categoryId ?? '',
    startMonth: recurrence?.startMonth ?? '',
    endMonth: recurrence?.endMonth ?? '',
  };
}

/**
 * Cadastrar ou editar uma assinatura ou receita recorrente. O trecho é o
 * pedaço da descrição do banco que reconhece a cobrança; numa assinatura, o
 * rateio padrão vale para cada cobrança que ela reconhecer.
 */
export function RecurrenceForm({
  kind,
  recurrence = null,
  onDone,
}: {
  readonly kind: IRecurrenceKind;
  readonly recurrence?: IRecurrence | null;
  readonly onDone?: () => void;
}) {
  const { formatCents } = useMoneyFormat();
  const copy = KIND_COPY[kind];
  const accounts = useAccounts();
  const categories = useCategories();
  const people = usePeople();
  const create = useCreateRecurrence();
  const update = useUpdateRecurrence();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [parts, setParts] = useState<Map<string, string>>(
    () =>
      new Map(
        (recurrence?.shares ?? [])
          .filter((share) => share.personId !== null && share.amountCents > 0)
          .map((share) => [share.personId!, centsToInput(share.amountCents)]),
      ),
  );
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<IRecurrenceForm, unknown, IRecurrenceValues>({
    resolver: zodResolver(recurrenceSchema),
    defaultValues: defaultsOf(recurrence),
  });

  const totalCents = parseCents(watch('amount')) ?? 0;
  const parsedParts = [...parts].map(([personId, text]) => ({ personId, cents: centsOf(text) }));
  const peopleCents = parsedParts.reduce((sum, part) => sum + (part.cents ?? 0), 0);
  const myCents = totalCents - peopleCents;
  const choosablePeople = (people.data ?? []).filter(
    (person) => !person.archived || parts.has(person.id),
  );

  const accountOptions = [
    { value: '', label: 'qualquer conta' },
    ...(accounts.data ?? [])
      .filter((account) => kind === 'EXPENSE' || account.type !== 'CREDIT')
      .map((account) => ({ value: account.id, label: accountLabel(account) })),
  ];
  const categoryOptions = [
    { value: '', label: 'sem categoria' },
    ...(categories.data ?? [])
      .filter(
        (category) =>
          category.kind === kind && (!category.archived || category.id === recurrence?.categoryId),
      )
      .map((category) => ({ value: category.id, label: category.name })),
  ];

  const sharesOf = (amountCents: number): readonly IShare[] | null | string => {
    if (kind === 'INCOME') return null;
    if (parsedParts.some((part) => part.cents === null)) return 'Use valores como 12,50 no rateio.';
    const withValue = parsedParts.filter((part) => (part.cents ?? 0) > 0);
    if (withValue.length === 0) return null;
    const mine = amountCents - peopleCents;
    if (mine < 0) return `As partes passam do valor em ${formatCents(-mine)}.`;
    return [
      ...withValue.map((part) => ({ personId: part.personId, amountCents: part.cents ?? 0 })),
      ...(mine > 0 ? [{ personId: null, amountCents: mine }] : []),
    ];
  };

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    const amountCents = parseCents(values.amount)!;
    const shares = sharesOf(amountCents);
    if (typeof shares === 'string') {
      setSubmitError(shares);
      return;
    }
    const input: IRecurrenceInput = {
      name: values.name,
      amountCents,
      dayOfMonth: values.day,
      accountId: values.accountId || null,
      contains: values.contains,
      tolerancePercent: values.tolerance,
      categoryId: values.categoryId || null,
      shares,
      startMonth: values.startMonth || null,
      endMonth: values.endMonth || null,
    };
    try {
      if (recurrence) await update.mutateAsync({ id: recurrence.id, input });
      else {
        await create.mutateAsync({ kind, ...input });
        reset(defaultsOf(null));
        setParts(new Map());
      }
      onDone?.();
    } catch (error) {
      setSubmitError(describeApiError(error, 'Não foi possível salvar. Tente de novo.'));
    }
  });

  const title = recurrence ? `editar ${recurrence.name}` : copy.create;
  return (
    <form
      noValidate
      aria-label={title}
      onSubmit={(event) => void onSubmit(event)}
      className="space-y-4 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="font-bold">{title}</h2>
      {submitError && <Alert>{submitError}</Alert>}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:items-start">
        <TextField label="Nome" error={errors.name?.message} {...register('name')} />
        <TextField
          label="Valor"
          inputMode="decimal"
          placeholder="0,00"
          error={errors.amount?.message}
          {...register('amount')}
        />
        <TextField
          label="Dia do mês"
          inputMode="numeric"
          placeholder="5"
          error={errors.day?.message}
          {...register('day')}
        />
        <SelectField
          label={kind === 'EXPENSE' ? 'Conta ou cartão' : 'Conta'}
          options={accountOptions}
          {...register('accountId')}
        />
        <TextField
          label="Trecho da descrição"
          placeholder={kind === 'EXPENSE' ? 'netflix' : 'salario'}
          error={errors.contains?.message}
          {...register('contains')}
        />
        <TextField
          label="Tolerância no valor (%)"
          inputMode="numeric"
          error={errors.tolerance?.message}
          {...register('tolerance')}
        />
        <SelectField label="Categoria" options={categoryOptions} {...register('categoryId')} />
        <TextField
          label="Mês de início"
          placeholder="2026-12"
          error={errors.startMonth?.message}
          {...register('startMonth')}
        />
        <TextField
          label="Mês do fim"
          placeholder="em aberto"
          error={errors.endMonth?.message}
          {...register('endMonth')}
        />
      </div>
      <p className="text-sm text-ink-muted">
        o trecho reconhece {kind === 'EXPENSE' ? 'a cobrança' : 'a entrada'} no extrato: maiúsculas
        e acentos não contam. sem mês de início, vale desde a primeira vez que aparecer.
      </p>

      {kind === 'EXPENSE' && choosablePeople.length > 0 && (
        <fieldset className="space-y-3">
          <legend className="text-sm font-medium">rateio padrão de cada cobrança</legend>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {choosablePeople.map((person) => (
              <TextField
                key={person.id}
                label={`Parte de ${person.name}`}
                inputMode="decimal"
                placeholder="0,00"
                value={parts.get(person.id) ?? ''}
                onChange={(event) => setParts(new Map(parts).set(person.id, event.target.value))}
              />
            ))}
          </div>
          {peopleCents > 0 && (
            <p className="text-sm" aria-live="polite">
              minha parte:{' '}
              <span className={myCents < 0 ? 'font-semibold text-negative' : 'font-semibold'}>
                <Money cents={myCents} />
              </span>
            </p>
          )}
        </fieldset>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          variant="dark"
          className="h-10"
          loading={create.isPending || update.isPending}
        >
          {recurrence ? 'salvar' : 'cadastrar'}
        </Button>
        {onDone && recurrence && (
          <Button variant="ghost" className="h-10" onClick={onDone}>
            cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
