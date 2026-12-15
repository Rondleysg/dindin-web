import { Link } from 'react-router';
import { uncategorizedLink } from './unclassified-income';
import { useState } from 'react';
import { clsx } from 'clsx';
import { Donut } from '@shared/ui/charts';
import { type IDashboard } from '../dashboard-api';
import { Panel } from '@shared/ui/panel';
import { Money } from '@shared/ui/money';
import { Delta } from '@shared/ui/delta';
import { StatusBadge } from '@shared/ui/status-badge';
import { formatMonth } from '@shared/lib/format';
import { categoriesConclusion } from './conclusions';

/** Até 6 fatias; o resto vira "outras", em cinza, para nenhuma cor se repetir. */
const MAX_SLICES = 6;
const OTHERS = 'others';

/** Para onde foi o meu gasto: a rosca e as categorias, com a variação contra o mês anterior. */
export function CategoriesCard({
  summary,
  className,
}: {
  readonly summary: IDashboard;
  readonly className?: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const { items, totalCents } = summary.categories;
  const before = new Map(summary.previous.categories.map((c) => [c.categoryId, c.cents]));
  const top = items.slice(0, MAX_SLICES);
  const rest = items.slice(MAX_SLICES);
  const rows = [
    ...top.map((item) => ({
      key: item.categoryId ?? 'none',
      name: item.name,
      color: item.color,
      cents: item.cents,
      before: before.get(item.categoryId) ?? null,
    })),
    ...(rest.length > 0
      ? [
          {
            key: OTHERS,
            name: 'outras',
            color: null,
            cents: rest.reduce((sum, item) => sum + item.cents, 0),
            before: null,
          },
        ]
      : []),
  ];
  const shown = rows.find((row) => row.key === active);
  const uncategorized = items.find((item) => item.categoryId === null)?.cents ?? 0;
  const previousName = formatMonth(summary.previous.month).split(' ')[0]!;

  return (
    <Panel
      title="para onde foi o meu gasto"
      conclusion={categoriesConclusion(summary.categories)}
      label="gasto por categoria"
      className={className}
      axis="pela data do lançamento"
    >
      {rows.length === 0 ? (
        <p className="text-sm text-ink-muted">nenhum gasto no mês.</p>
      ) : (
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start 2xl:flex-col 2xl:items-center">
          <Donut
            slices={rows.map((row) => ({ key: row.key, value: row.cents, color: row.color }))}
            label="o meu gasto, por categoria"
            size={148}
            active={active}
            onActive={setActive}
          >
            <span className="max-w-24 truncate text-xs text-ink-muted">
              {shown ? shown.name : 'total'}
            </span>
            <span className="text-sm font-extrabold tabular-nums">
              <Money cents={shown ? shown.cents : totalCents} />
            </span>
          </Donut>
          <ul className="w-full min-w-0 space-y-1">
            {rows.map((row) => (
              <li
                key={row.key}
                tabIndex={0}
                onPointerEnter={() => setActive(row.key)}
                onPointerLeave={() => setActive(null)}
                onFocus={() => setActive(row.key)}
                onBlur={() => setActive(null)}
                className={clsx(
                  'flex items-center justify-between gap-3 rounded-field px-2 py-1 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus',
                  active === row.key && 'bg-raised',
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden
                    className={clsx('size-2.5 shrink-0 rounded-sm', !row.color && 'bg-ink-muted')}
                    style={{ backgroundColor: row.color ?? undefined }}
                  />
                  <span className="truncate">{row.name}</span>
                </span>
                <span className="flex shrink-0 items-baseline gap-2">
                  {row.before !== null && (
                    <Delta
                      now={row.cents}
                      before={row.before}
                      meaning="higherIsBad"
                      against={previousName}
                      short
                    />
                  )}
                  <span className="tabular-nums">
                    <Money cents={row.cents} />
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {uncategorized > 0 && (
        <p className="mt-auto flex flex-wrap items-center gap-2 text-sm">
          <StatusBadge status="attention">
            <Money cents={uncategorized} /> ainda sem categoria
          </StatusBadge>
          <Link
            to={uncategorizedLink(summary.month)}
            className="font-semibold underline underline-offset-4"
          >
            categorizar
          </Link>
        </p>
      )}
    </Panel>
  );
}
