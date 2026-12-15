import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { clsx } from 'clsx';
import { formatDayHeading, toCivilDate } from '@shared/lib/format';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { accountLabel } from '@features/accounts/accounts-api';
import { useAccounts } from '@features/accounts/use-accounts';
import {
  CHOOSABLE_CLASSIFICATIONS,
  CLASSIFICATION_LABEL,
} from '@features/classification/classification-labels';
import { useCategories } from '@features/classification/use-classification';
import { BulkBar } from './bulk-bar';
import { ManualMovementForm } from './manual-movement-form';
import { useMovementFilters } from './movement-filters';
import { MovementRow } from './movement-row';
import { type IMovement, type IMovementDaySummary } from './movements-api';
import { useMovementSummary, useMovements, useReviewCount } from './use-movements';
import { PeriodSwitcher, StatementOverview } from './movements-summary';
import { Money } from '@shared/ui/money';
import { EmptyState, ErrorState, Loading, SkeletonList } from '@shared/ui/states';

const STATUS_OPTIONS = [
  { value: '', label: 'todos' },
  { value: 'PENDING', label: 'pendentes' },
  { value: 'POSTED', label: 'efetivados' },
];

function groupByDate(movements: readonly IMovement[]): [string, IMovement[]][] {
  const groups = new Map<string, IMovement[]>();
  for (const movement of movements) {
    const group = groups.get(movement.date) ?? [];
    group.push(movement);
    groups.set(movement.date, group);
  }
  return [...groups.entries()];
}

function ViewToggle({
  review,
  reviewCount,
  onChange,
}: {
  readonly review: boolean;
  readonly reviewCount: number | undefined;
  readonly onChange: (review: boolean) => void;
}) {
  const option = (active: boolean) =>
    clsx(
      'rounded-full px-4 py-2 text-sm font-semibold transition-colors',
      active ? 'bg-ink text-canvas' : 'text-ink-muted hover:bg-raised',
    );
  return (
    <div
      role="group"
      aria-label="O que mostrar"
      className="inline-flex gap-1 rounded-full border border-line bg-surface p-1"
    >
      <button
        type="button"
        aria-pressed={!review}
        className={option(!review)}
        onClick={() => onChange(false)}
      >
        tudo
      </button>
      <button
        type="button"
        aria-pressed={review}
        className={option(review)}
        onClick={() => onChange(true)}
      >
        a revisar{reviewCount !== undefined && ` · ${reviewCount}`}
      </button>
    </div>
  );
}

/** O que saiu e entrou no dia, do resumo: bate mesmo com o dia partido entre duas páginas. */
function DayTotal({ day }: { readonly day: IMovementDaySummary | undefined }) {
  if (!day || (day.outCents === 0 && day.inCents === 0)) return null;
  return (
    <p className="flex gap-3 text-xs text-ink-muted tabular-nums">
      {day.outCents > 0 && (
        <span className="whitespace-nowrap">
          saiu <Money cents={day.outCents} />
        </span>
      )}
      {day.inCents > 0 && (
        <span className="whitespace-nowrap text-good">
          entrou <Money cents={day.inCents} />
        </span>
      )}
    </p>
  );
}

export function MovementsPage() {
  const [filters, setFilter, controls] = useMovementFilters();
  const summary = useMovementSummary(filters);
  const accounts = useAccounts();
  const categories = useCategories();
  const movements = useMovements(filters);
  const reviewCount = useReviewCount();
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const accountList = accounts.data ?? [];
  const manualAccounts = accountList.filter((account) => account.origin === 'MANUAL');
  const categoryList = categories.data ?? [];
  const accountById = useMemo(
    () => new Map((accounts.data ?? []).map((account) => [account.id, account])),
    [accounts.data],
  );

  const items = movements.data?.pages.flatMap((page) => page.items) ?? [];
  const today = toCivilDate();
  const total = movements.data?.pages[0]?.total ?? 0;
  const hasNoAccount = accounts.isSuccess && accounts.data.length === 0;
  const allVisibleSelected = items.length > 0 && items.every((item) => selected.has(item.id));
  const dayTotals = new Map((summary.data?.days ?? []).map((day) => [day.date, day]));
  const range = controls.period.kind === 'range' ? controls.period : null;

  const toggle = (id: string): void =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAllVisible = (): void =>
    setSelected(allVisibleSelected ? new Set() : new Set(items.map((item) => item.id)));

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">extrato</h1>
          <p className="mt-1 text-ink-muted">todas as contas, do mais novo para o mais antigo.</p>
        </div>
        {manualAccounts.length > 0 ? (
          <Button
            variant="dark"
            onClick={() => setCreating((open) => !open)}
            aria-expanded={creating}
          >
            novo lançamento
          </Button>
        ) : (
          accounts.isSuccess && (
            <p className="text-sm text-ink-muted">
              dinheiro em espécie?{' '}
              <Link to="/conexoes" className="font-semibold text-ink underline underline-offset-4">
                crie uma conta manual
              </Link>
            </p>
          )
        )}
      </div>

      {creating && (
        <ManualMovementForm
          accounts={manualAccounts}
          categories={categoryList}
          onClose={() => setCreating(false)}
        />
      )}

      {!hasNoAccount && (
        <div className="space-y-4">
          <PeriodSwitcher controls={controls} filters={filters} />
          <StatementOverview
            controls={controls}
            filters={filters}
            summary={summary}
            reviewCount={reviewCount.data}
            onReview={() => setFilter('review', '1')}
          />
        </div>
      )}

      <ViewToggle
        review={filters.review === true}
        reviewCount={reviewCount.data}
        onChange={(review) => setFilter('review', review ? '1' : '')}
      />

      <form
        aria-label="Filtros do extrato"
        className="grid grid-cols-1 gap-4 rounded-card border border-line bg-surface p-5 sm:grid-cols-3"
        onSubmit={(event) => event.preventDefault()}
      >
        <SelectField
          label="Conta"
          value={filters.accountId ?? ''}
          onChange={(event) => setFilter('accountId', event.target.value)}
          options={[
            { value: '', label: 'todas' },
            ...accountList.map((account) => ({ value: account.id, label: accountLabel(account) })),
          ]}
        />
        <TextField
          label="De"
          type="date"
          value={range?.from ?? ''}
          max={range?.to ?? undefined}
          onChange={(event) => setFilter('from', event.target.value)}
        />
        <TextField
          label="Até"
          type="date"
          value={range?.to ?? ''}
          min={range?.from ?? undefined}
          onChange={(event) => setFilter('to', event.target.value)}
        />
        <SelectField
          label="Situação"
          value={filters.status ?? ''}
          onChange={(event) => setFilter('status', event.target.value)}
          options={STATUS_OPTIONS}
        />
        <SelectField
          label="Classificação"
          value={filters.classification ?? ''}
          onChange={(event) => setFilter('classification', event.target.value)}
          options={[
            { value: '', label: 'todas' },
            ...[...CHOOSABLE_CLASSIFICATIONS, 'UNCLASSIFIED' as const].map((value) => ({
              value,
              label: CLASSIFICATION_LABEL[value],
            })),
          ]}
        />
        <SelectField
          label="Categoria"
          value={filters.categoryId ?? ''}
          onChange={(event) => setFilter('categoryId', event.target.value)}
          options={[
            { value: '', label: 'todas' },
            { value: 'none', label: 'sem categoria' },
            ...categoryList.map((category) => ({ value: category.id, label: category.name })),
          ]}
        />
      </form>

      {hasNoAccount && (
        <EmptyState
          title={
            <>
              nenhum banco conectado ainda.{' '}
              <Link to="/conexoes" className="font-semibold text-ink underline underline-offset-4">
                conectar o primeiro
              </Link>
            </>
          }
        />
      )}
      {movements.isPending && (
        <Loading label="carregando o extrato">
          <SkeletonList rows={6} />
        </Loading>
      )}
      {movements.isError && (
        <ErrorState title="Não foi possível carregar o extrato." onRetry={movements.refetch} />
      )}
      {movements.isSuccess && items.length === 0 && !hasNoAccount && (
        <EmptyState
          title={
            <>
              {filters.review
                ? 'nada a revisar. tudo em dia.'
                : 'nenhum lançamento com esses filtros.'}
            </>
          }
        />
      )}

      {items.length > 0 && (
        <label className="flex items-center gap-2 px-1 text-sm font-medium text-ink-muted">
          <input
            type="checkbox"
            className="size-4 accent-ink"
            checked={allVisibleSelected}
            onChange={toggleAllVisible}
          />
          selecionar os {items.length} visíveis
        </label>
      )}

      {groupByDate(items).map(([date, group]) => (
        <section key={date} aria-label={formatDayHeading(date)} className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 px-1 text-sm">
            <h2 className="font-semibold text-ink-muted">{formatDayHeading(date)}</h2>
            <DayTotal day={dayTotals.get(date)} />
          </div>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {group.map((movement) => (
              <MovementRow
                key={movement.id}
                movement={movement}
                account={accountById.get(movement.accountId)}
                categories={categoryList}
                today={today}
                selected={selected.has(movement.id)}
                onToggleSelected={() => toggle(movement.id)}
                editing={editingId === movement.id}
                onToggleEditing={() =>
                  setEditingId((current) => (current === movement.id ? null : movement.id))
                }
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

      {selected.size > 0 && (
        <BulkBar
          ids={[...selected]}
          categories={categoryList}
          onDone={() => setSelected(new Set())}
        />
      )}
    </section>
  );
}
