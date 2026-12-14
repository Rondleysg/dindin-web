import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePeople } from '@features/people/use-people';
import { describeApiError } from '@shared/lib/describe-api-error';
import { centsToInput, parseCents, toCivilDate } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { FREQUENCY_OPTION, rateLabel } from './loan-labels';
import { type ILoan, type ILoanTerms } from './loans-api';
import { useCreateLoan, useLoanPreview, useUpdateLoan } from './use-loans';
import { Money } from '@shared/ui/money';
import { Loading, SkeletonText } from '@shared/ui/states';

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const money = z
  .string()
  .refine((value) => (parseCents(value) ?? 0) > 0, 'Use um valor como 1.000,00');
const date = z.string().regex(DATE, 'Escolha a data');

const loanSchema = z
  .object({
    personId: z.string().min(1, 'Escolha a pessoa'),
    principal: money,
    installment: money,
    count: z
      .string()
      .trim()
      .refine(
        (value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 360,
        'De 1 a 360 parcelas',
      ),
    frequency: z.enum(['WEEKLY', 'BIWEEKLY', 'MONTHLY']),
    lentOn: date,
    firstDueDate: date,
    contains: z
      .string()
      .trim()
      .max(80, 'Até 80 letras')
      .refine((value) => value === '' || value.replace(/[^\p{L}\d]/gu, '').length >= 3, {
        message: 'Use pelo menos 3 letras',
      }),
    note: z.string().trim().max(200, 'Até 200 letras'),
  })
  .refine((values) => values.firstDueDate >= values.lentOn, {
    path: ['firstDueDate'],
    message: 'O primeiro vencimento vem depois do empréstimo',
  });
type ILoanFormValues = z.infer<typeof loanSchema>;

function defaultsOf(loan: ILoan | null, personId: string): ILoanFormValues {
  return {
    personId: loan?.personId ?? personId,
    principal: loan ? centsToInput(loan.principalCents) : '',
    installment: loan ? centsToInput(loan.installmentCents) : '',
    count: loan ? String(loan.installmentsCount) : '',
    frequency: loan?.frequency ?? 'MONTHLY',
    lentOn: loan?.lentOn ?? toCivilDate(),
    firstDueDate: loan?.firstDueDate ?? '',
    contains: loan?.contains ?? '',
    note: loan?.note ?? '',
  };
}

/** Os termos completos do que está digitado, ou `null` enquanto falta algo. */
function termsOf(values: Partial<ILoanFormValues>): ILoanTerms | null {
  const principalCents = parseCents(values.principal ?? '');
  const installmentCents = parseCents(values.installment ?? '');
  const count = Number(values.count);
  if (!principalCents || !installmentCents || !Number.isInteger(count) || count < 1) return null;
  if (!DATE.test(values.lentOn ?? '') || !DATE.test(values.firstDueDate ?? '')) return null;
  return {
    principalCents,
    installmentCents,
    installmentsCount: count,
    frequency: values.frequency ?? 'MONTHLY',
    lentOn: values.lentOn!,
    firstDueDate: values.firstDueDate!,
  };
}

/** Espera a digitação parar antes de perguntar a taxa. */
function useSettled<T>(value: T, delayMs = 400): T {
  const [settled, setSettled] = useState(value);
  const key = JSON.stringify(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a chave já cobre o valor
  }, [key, delayMs]);
  return settled;
}

function Preview({ terms }: { readonly terms: ILoanTerms | null }) {
  const preview = useLoanPreview(terms);
  if (terms === null) {
    return (
      <p className="text-sm text-ink-muted">preencha os valores e as datas para ver a taxa.</p>
    );
  }
  if (preview.isError) {
    return (
      <p className="text-sm font-semibold text-negative" role="status">
        {describeApiError(preview.error, 'Não foi possível calcular a taxa.')}
      </p>
    );
  }
  if (!preview.data) return <p className="text-sm text-ink-muted">calculando…</p>;
  const { monthlyRatePercent, expectedProfitCents, totalExpectedCents } = preview.data;
  return (
    <p className="text-sm" role="status" aria-label="taxa do empréstimo">
      rende <span className="font-bold">{rateLabel(monthlyRatePercent)}</span> · você recebe{' '}
      <span className="font-semibold tabular-nums">
        <Money cents={totalExpectedCents} />
      </span>
      , com{' '}
      <span className="font-semibold tabular-nums">
        <Money cents={expectedProfitCents} />
      </span>{' '}
      de lucro
    </p>
  );
}

/**
 * Cadastrar ou corrigir um empréstimo. O combinado é a parcela: a taxa ao mês
 * aparece calculada enquanto se digita.
 */
export function LoanForm({
  loan = null,
  personId = '',
  onDone,
}: {
  readonly loan?: ILoan | null;
  readonly personId?: string;
  readonly onDone?: () => void;
}) {
  const people = usePeople();
  const create = useCreateLoan();
  const update = useUpdateLoan();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ILoanFormValues>({
    resolver: zodResolver(loanSchema),
    defaultValues: defaultsOf(loan, personId),
  });
  const values = watch();
  const terms = useSettled(termsOf(values));

  const personOptions = [
    { value: '', label: 'escolha…' },
    ...(people.data ?? [])
      .filter((person) => !person.archived || person.id === loan?.personId)
      .map((person) => ({ value: person.id, label: person.name })),
  ];

  // As opções de pessoa precisam existir antes do formulário, para a escolhida aparecer.
  if (people.isPending) {
    return (
      <Loading label="carregando as pessoas">
        <SkeletonText lines={4} />
      </Loading>
    );
  }

  const onSubmit = async (values: ILoanFormValues): Promise<void> => {
    setSubmitError(null);
    const input = {
      personId: values.personId,
      principalCents: parseCents(values.principal)!,
      installmentCents: parseCents(values.installment)!,
      installmentsCount: Number(values.count),
      frequency: values.frequency,
      lentOn: values.lentOn,
      firstDueDate: values.firstDueDate,
      contains: values.contains === '' ? null : values.contains,
      note: values.note === '' ? null : values.note,
    };
    try {
      if (loan) await update.mutateAsync({ id: loan.id, input });
      else {
        await create.mutateAsync(input);
        reset(defaultsOf(null, personId));
      }
      onDone?.();
    } catch (caught) {
      setSubmitError(describeApiError(caught, 'Não foi possível salvar. Tente de novo.'));
    }
  };

  return (
    <form
      aria-label={loan ? 'Corrigir empréstimo' : 'Novo empréstimo'}
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      className="space-y-4 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="font-bold">{loan ? 'corrigir empréstimo' : 'novo empréstimo'}</h2>
      {submitError && <Alert>{submitError}</Alert>}
      {people.data?.length === 0 && (
        <p className="text-sm text-ink-muted">
          cadastre a pessoa antes, em <span className="font-semibold">pessoas</span>.
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-3 sm:items-start">
        <SelectField
          label="Pessoa"
          options={personOptions}
          aria-invalid={errors.personId ? true : undefined}
          // Controlado: sem isso, o padrão que não é a primeira opção não aparece na seleção.
          value={values.personId}
          {...register('personId')}
        />
        <TextField
          label="Valor emprestado"
          inputMode="decimal"
          placeholder="1.000,00"
          error={errors.principal?.message}
          {...register('principal')}
        />
        <TextField
          label="Valor da parcela"
          inputMode="decimal"
          placeholder="130,00"
          error={errors.installment?.message}
          {...register('installment')}
        />
        <TextField
          label="Número de parcelas"
          inputMode="numeric"
          placeholder="10"
          error={errors.count?.message}
          {...register('count')}
        />
        <SelectField
          label="Paga"
          options={(['WEEKLY', 'BIWEEKLY', 'MONTHLY'] as const).map((value) => ({
            value,
            label: FREQUENCY_OPTION[value],
          }))}
          value={values.frequency}
          {...register('frequency')}
        />
        <TextField
          label="Data do empréstimo"
          type="date"
          error={errors.lentOn?.message}
          {...register('lentOn')}
        />
        <TextField
          label="Primeiro vencimento"
          type="date"
          error={errors.firstDueDate?.message}
          {...register('firstDueDate')}
        />
        <TextField
          label="Como aparece no extrato (opcional)"
          placeholder="o nome no Pix"
          error={errors.contains?.message}
          {...register('contains')}
        />
        <TextField
          label="Observação (opcional)"
          error={errors.note?.message}
          {...register('note')}
        />
      </div>
      {errors.personId && (
        <p className="text-sm font-semibold text-negative">{errors.personId.message}</p>
      )}
      <Preview terms={terms} />
      <p className="text-sm text-ink-muted">
        quando o Pix da pessoa cair no extrato com o valor da parcela, o Dindin liga ao empréstimo.
        Se o nome no Pix for diferente do nome dela aqui, preencha &quot;como aparece no
        extrato&quot;.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          variant="dark"
          className="h-10"
          loading={create.isPending || update.isPending}
        >
          {loan ? 'salvar' : 'cadastrar'}
        </Button>
        {onDone && (
          <Button variant="ghost" className="h-10" onClick={onDone}>
            cancelar
          </Button>
        )}
      </div>
    </form>
  );
}
