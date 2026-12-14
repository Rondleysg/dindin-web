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
import { EmptyState, ErrorState, Loading, SkeletonList } from '@shared/ui/states';

function describeCreateError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === NETWORK_ERROR_CODE)
      return 'Não foi possível conectar ao Dindin. Tente de novo em instantes.';
    // 404 (código que a Pluggy não conhece), 409 (já conectado), 502 (Pluggy fora): a API explica.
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
          cada conexão é um banco. o dindin traz as contas, os cartões e o extrato sozinho; você não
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
          <li>no Meu Pluggy (meu.pluggy.ai), autorize o seu banco;</li>
          <li>
            no painel da Pluggy (dashboard.pluggy.ai), abra a sua aplicação, entre em Demo e conecte
            o MeuPluggy, escolhendo o banco. Um banco por vez;
          </li>
          <li>em Connected Items, clique no banco e copie o código que aparece.</li>
        </ol>
        {submitError && <Alert>{submitError}</Alert>}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
          <div className="flex-1 text-ink">
            <TextField
              label="Código da conexão"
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

      {connections.isPending && (
        <Loading label="carregando as conexões">
          <SkeletonList rows={2} />
        </Loading>
      )}
      {connections.isError && (
        <ErrorState title="Não foi possível carregar as conexões." onRetry={connections.refetch} />
      )}
      {connections.isSuccess && connections.data.length === 0 && (
        <EmptyState
          title={<>nenhum banco conectado ainda. siga os passos acima para conectar o primeiro.</>}
        />
      )}
      {connections.data?.map((connection) => (
        <ConnectionCard key={connection.id} connection={connection} />
      ))}

      <ManualAccountsSection />
    </section>
  );
}
