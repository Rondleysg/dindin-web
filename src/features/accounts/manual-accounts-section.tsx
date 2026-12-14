import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { describeApiError } from '@shared/lib/describe-api-error';
import { parseCents } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { type IManualAccountSubtype } from './accounts-api';
import { useAccounts, useCreateManualAccount } from './use-accounts';
import { Money } from '@shared/ui/money';

const SUBTYPE_LABEL: Record<IManualAccountSubtype, string> = {
  CASH: 'dinheiro',
  BENEFIT: 'benefício',
  OTHER: 'outra',
};

const schema = z.object({
  name: z.string().trim().min(1, 'Dê um nome').max(60),
  subtype: z.enum(['CASH', 'BENEFIT', 'OTHER']),
  openingBalance: z
    .string()
    .refine(
      (value) => value.trim() === '' || parseCents(value) !== null,
      'Use um valor como 50,00',
    ),
});
type IManualAccountForm = z.infer<typeof schema>;

/** Carteira, vale-refeição: contas fora do Open Finance, com lançamentos digitados. */
export function ManualAccountsSection() {
  const accounts = useAccounts();
  const create = useCreateManualAccount();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IManualAccountForm>({
    resolver: zodResolver(schema),
    defaultValues: { name: '', subtype: 'CASH', openingBalance: '' },
  });
  const manual = (accounts.data ?? []).filter((account) => account.origin === 'MANUAL');

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await create.mutateAsync({
        name: values.name,
        subtype: values.subtype,
        openingBalanceCents: parseCents(values.openingBalance) ?? 0,
      });
      reset();
    } catch (error) {
      setSubmitError(describeApiError(error, 'Não foi possível criar. Tente de novo.'));
    }
  });

  return (
    <section aria-labelledby="titulo-manuais" className="space-y-4">
      <div>
        <h2 id="titulo-manuais" className="text-xl font-extrabold tracking-tight">
          contas manuais
        </h2>
        <p className="text-sm text-ink-muted">
          dinheiro em espécie, cartão de benefício, o que não está no Open Finance. os lançamentos
          delas você digita no extrato.
        </p>
      </div>
      {manual.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {manual.map((account) => (
            <li key={account.id} className="flex items-center justify-between px-5 py-3">
              <span>
                <span className="font-semibold">{account.name}</span>{' '}
                <span className="text-sm text-ink-muted">
                  · {SUBTYPE_LABEL[account.subtype as IManualAccountSubtype] ?? account.subtype}
                </span>
              </span>
              <span className="font-bold tabular-nums">
                <Money cents={account.balanceCents} currency={account.currencyCode} />
              </span>
            </li>
          ))}
        </ul>
      )}
      <form
        noValidate
        aria-label="Nova conta manual"
        onSubmit={(event) => void onSubmit(event)}
        className="space-y-3 rounded-card border border-line bg-surface p-5"
      >
        {submitError && <Alert>{submitError}</Alert>}
        <div className="grid gap-3 sm:grid-cols-[1fr_10rem_10rem_auto] sm:items-start">
          <TextField label="Nome" error={errors.name?.message} {...register('name')} />
          <SelectField
            label="Tipo"
            options={Object.entries(SUBTYPE_LABEL).map(([value, label]) => ({ value, label }))}
            {...register('subtype')}
          />
          <TextField
            label="Saldo inicial"
            inputMode="decimal"
            placeholder="0,00"
            error={errors.openingBalance?.message}
            {...register('openingBalance')}
          />
          <Button type="submit" variant="dark" className="sm:mt-7" loading={create.isPending}>
            criar conta
          </Button>
        </div>
      </form>
    </section>
  );
}
