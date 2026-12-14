import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { describeApiError } from '@shared/lib/describe-api-error';
import { parseCents, toCivilDate } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { accountLabel, type IAccountListItem } from '@features/accounts/accounts-api';
import { type ICategory } from '@features/classification/classification-api';
import { usePeople } from '@features/people/use-people';
import { loanOptionLabel } from '@features/loans/loan-labels';
import { useLoans } from '@features/loans/use-loans';
import { useCreateManualMovement } from './use-movements';
import { useMoneyFormat } from '@shared/ui/use-money-format';

const schema = z.object({
  accountId: z.string().min(1, 'Escolha a conta'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Escolha a data'),
  direction: z.enum(['OUT', 'IN']),
  amount: z.string().refine((value) => parseCents(value) !== null, 'Use um valor como 12,50'),
  description: z.string().trim().min(1, 'Descreva o lançamento').max(120),
  categoryId: z.string(),
  personId: z.string(),
  loanId: z.string(),
});
type IManualMovementForm = z.infer<typeof schema>;

/** Dinheiro em espécie, cartão de benefício: o que o banco não conta. */
export function ManualMovementForm({
  accounts,
  categories,
  onClose,
}: {
  readonly accounts: readonly IAccountListItem[];
  readonly categories: readonly ICategory[];
  readonly onClose: () => void;
}) {
  const { maskMoney } = useMoneyFormat();
  const create = useCreateManualMovement();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const people = usePeople();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<IManualMovementForm>({
    resolver: zodResolver(schema),
    defaultValues: {
      accountId: accounts[0]?.id ?? '',
      date: toCivilDate(),
      direction: 'OUT',
      amount: '',
      description: '',
      categoryId: '',
      personId: '',
      loanId: '',
    },
  });
  const isInflow = watch('direction') === 'IN';
  const activePeople = (people.data ?? []).filter((person) => !person.archived);
  const loans = useLoans();
  const activeLoans = (loans.data ?? []).filter((loan) => loan.status === 'ACTIVE');
  const loanChosen = watch('loanId') !== '';

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    const cents = parseCents(values.amount) ?? 0;
    try {
      await create.mutateAsync({
        accountId: values.accountId,
        date: values.date,
        amountCents: values.direction === 'OUT' ? -cents : cents,
        description: values.description,
        ...(values.categoryId ? { categoryId: values.categoryId } : {}),
        ...(values.loanId
          ? { loanId: values.loanId }
          : values.direction === 'IN' && values.personId
            ? { personId: values.personId }
            : {}),
      });
      onClose();
    } catch (error) {
      setSubmitError(describeApiError(error, 'Não foi possível lançar. Tente de novo.'));
    }
  });

  return (
    <form
      noValidate
      aria-label="Novo lançamento manual"
      onSubmit={(event) => void onSubmit(event)}
      className="space-y-4 rounded-card border border-line bg-surface p-5"
    >
      {submitError && <Alert>{submitError}</Alert>}
      <div className="grid gap-4 sm:grid-cols-3">
        <SelectField
          label="Conta"
          options={accounts.map((account) => ({ value: account.id, label: accountLabel(account) }))}
          {...register('accountId')}
        />
        <TextField label="Data" type="date" error={errors.date?.message} {...register('date')} />
        <SelectField
          label="Tipo"
          options={[
            { value: 'OUT', label: 'saída' },
            { value: 'IN', label: 'entrada' },
          ]}
          {...register('direction')}
        />
        <TextField
          label="Valor"
          inputMode="decimal"
          placeholder="12,50"
          error={errors.amount?.message}
          {...register('amount')}
        />
        <TextField
          label="Descrição"
          error={errors.description?.message}
          {...register('description')}
        />
        <SelectField
          label="Categoria"
          options={[
            { value: '', label: 'sem categoria' },
            ...categories.filter((c) => !c.archived).map((c) => ({ value: c.id, label: c.name })),
          ]}
          {...register('categoryId')}
        />
        {activeLoans.length > 0 && (
          <SelectField
            label={isInflow ? 'Parcela de empréstimo' : 'Dinheiro emprestado'}
            options={[
              { value: '', label: 'não é de empréstimo' },
              ...activeLoans.map((loan) => ({
                value: loan.id,
                label: maskMoney(loanOptionLabel(loan)),
              })),
            ]}
            {...register('loanId')}
          />
        )}
        {isInflow && !loanChosen && activePeople.length > 0 && (
          <SelectField
            label="Quem pagou"
            options={[
              { value: '', label: 'ninguém: não é devolução' },
              ...activePeople.map((person) => ({ value: person.id, label: person.name })),
            ]}
            {...register('personId')}
          />
        )}
      </div>
      <div className="flex gap-2">
        <Button type="submit" variant="dark" loading={create.isPending}>
          lançar
        </Button>
        <Button variant="ghost" onClick={onClose}>
          cancelar
        </Button>
      </div>
    </form>
  );
}
