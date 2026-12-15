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
import { EmptyState, ErrorState, Loading, SkeletonKpi, SkeletonList } from '@shared/ui/states';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { PlusIcon } from '@shared/ui/icons';
import { EASE_OUT, FIRST_LOAD } from '@shared/ui/motion/presets';
import { ConnectionsOverview } from './connections-overview';

function describeCreateError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === NETWORK_ERROR_CODE)
      return 'Não foi possível conectar ao Dindin. Tente de novo em instantes.';
    // 404 (código que a Pluggy não conhece), 409 (já conectado), 502 (Pluggy fora): a API explica.
    if (error.status < 500 || error.status === 502) return error.message;
  }
  return 'Algo deu errado ao conectar. Tente de novo.';
}

/** O passo a passo e o campo do código. O formulário amarelo é o destaque da tela. */
function ConnectForm() {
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
          no painel da Pluggy (dashboard.pluggy.ai), abra a sua aplicação, entre em Demo e conecte o
          MeuPluggy, escolhendo o banco. Um banco por vez;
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
  );
}

export function ConnectionsPage() {
  const connections = useConnections();
  const reduce = useReducedMotion();
  const [connectOpen, setConnectOpen] = useState(false);
  const list = connections.data ?? [];
  const empty = connections.isSuccess && list.length === 0;

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">conexões</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          cada conexão é um banco. o dindin traz as contas, os cartões e o extrato sozinho; você não
          digita nada.
        </p>
      </div>

      {(empty || connections.isError) && <ConnectForm />}

      {connections.isPending && (
        <Loading label="carregando as conexões">
          <SkeletonKpi />
          <SkeletonList rows={2} />
        </Loading>
      )}
      {connections.isError && (
        <ErrorState title="Não foi possível carregar as conexões." onRetry={connections.refetch} />
      )}
      {empty && (
        <EmptyState
          title={<>nenhum banco conectado ainda. siga os passos acima para conectar o primeiro.</>}
        />
      )}
      {list.length > 0 && (
        <motion.div
          variants={FIRST_LOAD}
          initial={reduce ? false : 'hidden'}
          animate="shown"
          className="space-y-4"
        >
          <ConnectionsOverview connections={list} />
          {list.map((connection) => (
            <ConnectionCard key={connection.id} connection={connection} />
          ))}
        </motion.div>
      )}
      {list.length > 0 && (
        <div className="space-y-3">
          <button
            type="button"
            aria-expanded={connectOpen}
            onClick={() => setConnectOpen(!connectOpen)}
            className="flex items-center gap-1.5 px-1 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            <PlusIcon className="size-4" strokeWidth={2.4} />
            {connectOpen ? 'fechar' : 'conectar outro banco'}
          </button>
          <AnimatePresence initial={false}>
            {connectOpen && (
              <motion.div
                initial={reduce ? false : { height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
                className="overflow-hidden"
              >
                <ConnectForm />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <ManualAccountsSection />
    </section>
  );
}
