import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ApiError, NETWORK_ERROR_CODE } from '@shared/lib/api-client';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { TextField } from '@shared/ui/text-field';
import { ManualAccountsSection } from '@features/accounts/manual-accounts-section';
import { ConnectionCard } from './connection-card';
import { connectionFormSchema, type IConnectionForm } from './connection-schema';
import { useConnections, useCreateConnection } from './use-connections';

function describeCreateError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === NETWORK_ERROR_CODE)
      return 'Não foi possível falar com a API. Tente de novo.';
    // 404 (item que a Pluggy não conhece), 409 (já conectado), 502 (Pluggy fora): a API explica.
    if (error.status < 500 || error.status === 502) return error.message;
  }
  return 'Algo deu errado ao conectar. Tente de novo.';
}

export function ConnectionsPage() {
  const connections = useConnections();
  const create = useCreateConnection();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<IConnectionForm>({ resolver: zodResolver(connectionFormSchema) });

  const onSubmit = handleSubmit(async ({ itemId }) => {
    setSubmitError(null);
    try {
      await create.mutateAsync(itemId);
      reset();
    } catch (error) {
      setSubmitError(describeCreateError(error));
    }
  });

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">conexões</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          cada conexão é um banco lido pela Pluggy. o dindin traz as contas e o extrato; você não
          digita nada.
        </p>
      </div>

      <form
        noValidate
        onSubmit={(event) => void onSubmit(event)}
        aria-labelledby="titulo-conectar"
        className="space-y-4 rounded-card bg-brand p-6 text-on-brand"
      >
        <h2 id="titulo-conectar" className="text-xl font-extrabold tracking-tight">
          conectar um banco
        </h2>
        <ol className="list-decimal space-y-1 pl-5 text-sm font-medium opacity-80">
          <li>no Meu Pluggy, autorize o banco pelo Open Finance;</li>
          <li>
            no Dashboard da Pluggy, em Applications → sua aplicação → Demo, conecte uma conta pelo
            conector MeuPluggy e escolha o banco. Cada banco vira um item;
          </li>
          <li>clique no item em Connected Items e copie o id.</li>
        </ol>
        {submitError && <Alert>{submitError}</Alert>}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1 text-ink">
            <TextField
              label="itemId da Pluggy"
              placeholder="00000000-0000-0000-0000-000000000000"
              autoComplete="off"
              spellCheck={false}
              error={errors.itemId?.message}
              className="font-mono"
              {...register('itemId')}
            />
          </div>
          <Button type="submit" variant="dark" className="sm:mt-7" loading={create.isPending}>
            conectar
          </Button>
        </div>
      </form>

      {connections.isPending && <p className="text-ink-muted">Carregando as conexões…</p>}
      {connections.isError && <Alert>Não foi possível carregar as conexões.</Alert>}
      {connections.isSuccess && connections.data.length === 0 && (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-ink-muted">
          nenhuma conexão ainda. cole o primeiro itemId acima.
        </p>
      )}
      {connections.data?.map((connection) => (
        <ConnectionCard key={connection.id} connection={connection} />
      ))}

      <ManualAccountsSection />
    </section>
  );
}
