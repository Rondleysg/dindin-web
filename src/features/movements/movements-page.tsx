import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { clsx } from 'clsx';
import { formatDayHeading, formatSignedCents, toCivilDate } from '@shared/lib/format';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { type IAccount } from '@features/connections/connections-api';
import { useConnections } from '@features/connections/use-connections';
import { type IMovement, type IMovementFilters, type IMovementMethod } from './movements-api';
import { useMovements } from './use-movements';

const METHOD_LABEL: Record<IMovementMethod, string | null> = {
  PIX: 'pix',
  TED: 'ted',
  DOC: 'doc',
  TRANSFER: 'transferência',
  BOLETO: 'boleto',
  CARD: 'cartão',
  BILL_PAYMENT: 'pagamento de fatura',
  FEE: 'tarifa',
  WITHDRAWAL: 'saque',
  DEPOSIT: 'depósito',
  REFUND: 'estorno',
  OTHER: null,
};

const STATUS_OPTIONS = [
  { value: '', label: 'todos' },
  { value: 'PENDING', label: 'pendentes' },
  { value: 'POSTED', label: 'efetivados' },
];

/** Os filtros vivem na URL: dá para voltar, recarregar e compartilhar o recorte. */
function useFilters(): [IMovementFilters, (key: keyof IMovementFilters, value: string) => void] {
  const [params, setParams] = useSearchParams();
  const filters = useMemo<IMovementFilters>(() => {
    const status = params.get('status');
    return {
      ...(params.get('conta') ? { accountId: params.get('conta') ?? undefined } : {}),
      ...(params.get('de') ? { from: params.get('de') ?? undefined } : {}),
      ...(params.get('ate') ? { to: params.get('ate') ?? undefined } : {}),
      ...(status === 'PENDING' || status === 'POSTED' ? { status } : {}),
    };
  }, [params]);

  const PARAM: Record<keyof IMovementFilters, string> = {
    accountId: 'conta',
    from: 'de',
    to: 'ate',
    status: 'status',
  };
  const setFilter = (key: keyof IMovementFilters, value: string): void => {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(PARAM[key], value);
        else next.delete(PARAM[key]);
        return next;
      },
      { replace: true },
    );
  };
  return [filters, setFilter];
}

function groupByDate(movements: readonly IMovement[]): [string, IMovement[]][] {
  const groups = new Map<string, IMovement[]>();
  for (const movement of movements) {
    const group = groups.get(movement.date) ?? [];
    group.push(movement);
    groups.set(movement.date, group);
  }
  return [...groups.entries()];
}

function MovementRow({
  movement,
  account,
  today,
}: {
  readonly movement: IMovement;
  readonly account: IAccount | undefined;
  readonly today: string;
}) {
  // Parcelas que o banco já lançou para os próximos meses: ainda não aconteceram.
  const isFuture = movement.date > today;
  const details = [
    account?.name,
    METHOD_LABEL[movement.method],
    movement.installment && `parcela ${movement.installment.number}/${movement.installment.total}`,
    movement.counterpartyName,
  ].filter(Boolean);

  return (
    <li className="flex items-center justify-between gap-4 px-5 py-4">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          <span className="truncate">{movement.description}</span>
          {isFuture && <Badge>futuro</Badge>}
          {!isFuture && movement.status === 'PENDING' && <Badge tone="brand">pendente</Badge>}
        </p>
        <p className="truncate text-sm text-ink-muted">{details.join(' · ')}</p>
      </div>
      <p
        className={clsx(
          'shrink-0 font-bold whitespace-nowrap tabular-nums',
          movement.amountCents > 0 ? 'text-positive' : 'text-ink',
        )}
      >
        {formatSignedCents(movement.amountCents, account?.currencyCode)}
      </p>
    </li>
  );
}

export function MovementsPage() {
  const [filters, setFilter] = useFilters();
  const connections = useConnections();
  const movements = useMovements(filters);

  const accounts = useMemo(
    () => connections.data?.flatMap((connection) => connection.accounts) ?? [],
    [connections.data],
  );
  const accountById = useMemo(
    () => new Map(accounts.map((account) => [account.id, account])),
    [accounts],
  );

  const items = movements.data?.pages.flatMap((page) => page.items) ?? [];
  const today = toCivilDate();
  const total = movements.data?.pages[0]?.total ?? 0;
  const hasNoConnection = connections.isSuccess && connections.data.length === 0;

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">extrato</h1>
        <p className="mt-1 text-ink-muted">todas as contas, do mais novo para o mais antigo.</p>
      </div>

      <form
        aria-label="Filtros do extrato"
        className="grid gap-4 rounded-card border border-line bg-surface p-5 sm:grid-cols-4"
        onSubmit={(event) => event.preventDefault()}
      >
        <SelectField
          label="Conta"
          value={filters.accountId ?? ''}
          onChange={(event) => setFilter('accountId', event.target.value)}
          options={[
            { value: '', label: 'todas' },
            ...accounts.map((account) => ({
              value: account.id,
              label: account.numberLast4
                ? `${account.name} •••• ${account.numberLast4}`
                : account.name,
            })),
          ]}
        />
        <TextField
          label="De"
          type="date"
          value={filters.from ?? ''}
          max={filters.to}
          onChange={(event) => setFilter('from', event.target.value)}
        />
        <TextField
          label="Até"
          type="date"
          value={filters.to ?? ''}
          min={filters.from}
          onChange={(event) => setFilter('to', event.target.value)}
        />
        <SelectField
          label="Situação"
          value={filters.status ?? ''}
          onChange={(event) => setFilter('status', event.target.value)}
          options={STATUS_OPTIONS}
        />
      </form>

      {hasNoConnection && (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-ink-muted">
          nenhum banco conectado ainda.{' '}
          <Link to="/conexoes" className="font-semibold text-ink underline underline-offset-4">
            conectar o primeiro
          </Link>
        </p>
      )}
      {movements.isPending && <p className="text-ink-muted">Carregando o extrato…</p>}
      {movements.isError && <Alert>Não foi possível carregar o extrato.</Alert>}
      {movements.isSuccess && items.length === 0 && !hasNoConnection && (
        <p className="rounded-card border border-dashed border-line p-8 text-center text-ink-muted">
          nenhum lançamento com esses filtros.
        </p>
      )}

      {groupByDate(items).map(([date, group]) => (
        <section key={date} aria-label={formatDayHeading(date)} className="space-y-2">
          <h2 className="px-1 text-sm font-semibold text-ink-muted">{formatDayHeading(date)}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {group.map((movement) => (
              <MovementRow
                key={movement.id}
                movement={movement}
                account={accountById.get(movement.accountId)}
                today={today}
              />
            ))}
          </ul>
        </section>
      ))}

      {items.length > 0 && (
        <div className="flex flex-col items-center gap-3 py-2">
          <p className="text-sm text-ink-muted">
            mostrando {items.length} de {total}
          </p>
          {movements.hasNextPage && (
            <Button
              variant="dark"
              loading={movements.isFetchingNextPage}
              onClick={() => void movements.fetchNextPage()}
            >
              carregar mais
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
