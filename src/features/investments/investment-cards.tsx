import { useState } from 'react';
import { clsx } from 'clsx';
import {
  formatCompactCents,
  formatRelativeDay,
  formatShortDate,
  HIDDEN_MONEY,
  plural,
  toCivilDate,
} from '@shared/lib/format';
import { Donut, type IProjectionMark, ProjectionChart, Sparkline } from '@shared/ui/charts';
import { MinusIcon, PlusIcon, TrendDownIcon, TrendUpIcon } from '@shared/ui/icons';
import { KpiCard } from '@shared/ui/kpi-card';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import {
  evolutionConclusion,
  holdingsConclusion,
  type IWhereKind,
  monthConclusion,
  whereConclusion,
} from './conclusions';
import { shortEntityName, typeLabel } from './investment-labels';
import { type IInvestmentOverview } from './investments-api';

/** As cores das fatias, na ordem fixa do kit. */
const SERIES = [
  'var(--color-series-1)',
  'var(--color-series-2)',
  'var(--color-series-3)',
  'var(--color-series-4)',
] as const;

/**
 * O destaque: o total aplicado, caixinhas incluídas, e como ele andou desde a
 * primeira foto. Com uma foto só, diz quando a linha aparece.
 */
export function HoldingsCard({
  overview,
  className,
}: {
  readonly overview: IInvestmentOverview;
  readonly className?: string;
}) {
  const { formatCents } = useMoneyFormat();
  const points = overview.evolution;
  const first = points[0];
  const last = points.at(-1);
  const diff = first && last ? last.cents - first.cents : 0;
  const Arrow = diff > 0 ? TrendUpIcon : TrendDownIcon;
  return (
    <Panel
      title="investido agora"
      conclusion={holdingsConclusion(overview, formatCents)}
      tone="brand"
      className={className}
    >
      <Money cents={overview.totalCents} size="hero" animate className="block whitespace-nowrap" />
      {first && last && points.length >= 2 ? (
        <div className="flex flex-1 flex-col justify-end gap-2 border-t border-on-brand/15 pt-4">
          <Sparkline
            values={points.map((point) => point.cents)}
            label={`o saldo de ${formatShortDate(first.date)} a ${formatShortDate(last.date)}`}
            className="h-16 w-full text-on-brand xl:h-24"
          />
          <p className="flex items-center gap-1.5 text-sm font-semibold">
            {diff !== 0 && <Arrow aria-hidden className="size-4 shrink-0" strokeWidth={2.4} />}
            {diff === 0 ? (
              `igual a ${formatShortDate(first.date)}`
            ) : (
              <span>
                <Money cents={Math.abs(diff)} animate={false} /> a {diff > 0 ? 'mais' : 'menos'} que
                em {formatShortDate(first.date)}
              </span>
            )}
          </p>
        </div>
      ) : (
        <p className="text-sm opacity-75">
          a linha do saldo aparece a partir do segundo dia: o banco só informa o saldo de agora, e o
          Dindin guarda uma foto por dia.
        </p>
      )}
    </Panel>
  );
}

function Pending({ children }: { readonly children: string }) {
  return (
    <span>
      <StatusBadge status="neutral">{children}</StatusBadge>
    </span>
  );
}

const meaningOf = (cents: number): 'good' | 'bad' | undefined =>
  cents > 0 ? 'good' : cents < 0 ? 'bad' : undefined;

/** Os 4 números ao lado do destaque. Sem dado, uma etiqueta que diz por quê, nunca "—". */
export function InvestmentKpis({ overview }: { readonly overview: IInvestmentOverview }) {
  const { yieldSince, month, realized } = overview;
  const moved = month.appliedCents > 0 || month.withdrawnCents > 0;
  return (
    <>
      <KpiCard
        label="rendimento"
        value={
          overview.active.length === 0 ? (
            <Pending>sem investimento ativo</Pending>
          ) : overview.profitKnown === 'NONE' ? (
            <Pending>o banco não informa</Pending>
          ) : (
            <Money
              cents={overview.profitCents}
              size="kpi"
              signed
              meaning={meaningOf(overview.profitCents)}
              className="whitespace-nowrap"
            />
          )
        }
        hint={
          overview.active.length > 0 && overview.profitKnown !== 'NONE' ? (
            <>
              sobre <Money cents={overview.investedCents} /> aplicados
              {overview.profitKnown === 'SOME' && ', em parte dos investimentos'}
            </>
          ) : undefined
        }
      />
      <KpiCard
        label={
          yieldSince ? `rendeu desde ${formatShortDate(yieldSince.from)}` : 'rendeu no período'
        }
        value={
          yieldSince ? (
            <Money
              cents={yieldSince.cents}
              size="kpi"
              signed
              meaning={meaningOf(yieldSince.cents)}
              className="whitespace-nowrap"
            />
          ) : (
            <Pending>ainda não dá para calcular</Pending>
          )
        }
        hint={
          yieldSince
            ? overview.reserves.length > 0
              ? 'sem contar as caixinhas'
              : `em ${plural(yieldSince.count, 'investimento', 'investimentos')}`
            : overview.evolution.length < 2
              ? 'precisa de dois dias de fotos'
              : 'só conta investimentos: as caixinhas não informam o que entra e sai'
        }
      />
      <KpiCard
        label="este mês"
        value={
          moved ? (
            <Money
              cents={month.appliedCents - month.withdrawnCents}
              size="kpi"
              signed
              className="whitespace-nowrap"
            />
          ) : (
            <Pending>sem movimento</Pending>
          )
        }
        hint={
          moved ? (
            <>
              <Money cents={month.appliedCents} /> aplicados, <Money cents={month.withdrawnCents} />{' '}
              resgatados
            </>
          ) : (
            'nenhuma aplicação ou resgate'
          )
        }
      />
      <KpiCard
        label="lucro dos resgatados"
        value={
          realized.count > 0 ? (
            <Money
              cents={realized.profitCents}
              size="kpi"
              signed
              meaning={meaningOf(realized.profitCents)}
              className="whitespace-nowrap"
            />
          ) : (
            <Pending>nenhum resgate</Pending>
          )
        }
        hint={
          realized.chargesCents > 0 ? (
            <>
              <Money cents={realized.chargesCents} /> de imposto e IOF
            </>
          ) : undefined
        }
      />
    </>
  );
}

/** No máximo 4 partes: da quarta em diante, tudo vira "outros". */
function foldParts(
  parts: readonly { readonly name: string; readonly cents: number }[],
): { name: string; cents: number }[] {
  if (parts.length <= SERIES.length) return [...parts];
  const head = parts.slice(0, SERIES.length - 1);
  const rest = parts.slice(SERIES.length - 1).reduce((sum, part) => sum + part.cents, 0);
  return [...head, { name: 'outros', cents: rest }];
}

const TABS: readonly { readonly kind: IWhereKind; readonly label: string }[] = [
  { kind: 'type', label: 'por tipo' },
  { kind: 'bank', label: 'por banco' },
];

/** Onde está o dinheiro: a rosca por tipo ou por banco, com a legenda. */
export function WhereCard({ overview }: { readonly overview: IInvestmentOverview }) {
  const [kind, setKind] = useState<IWhereKind>('type');
  const [active, setActive] = useState<string | null>(null);
  const parts = foldParts(
    kind === 'type'
      ? overview.byType.map((part) => ({ name: typeLabel(part.key), cents: part.cents }))
      : overview.byInstitution.map((part) => ({
          name: shortEntityName(part.name),
          cents: part.cents,
        })),
  );
  const total = parts.reduce((sum, part) => sum + part.cents, 0);
  const shown = parts.find((part) => part.name === active) ?? parts[0];
  const share = (cents: number): string =>
    total > 0 ? `${Math.round((cents / total) * 100)}%` : '0%';

  return (
    <Panel
      title="onde está"
      conclusion={whereConclusion(parts, kind)}
      action={
        <div
          role="tablist"
          aria-label="dividir"
          className="flex shrink-0 gap-1 rounded-full bg-raised p-1"
        >
          {TABS.map((tab) => (
            <button
              key={tab.kind}
              type="button"
              role="tab"
              aria-selected={kind === tab.kind}
              onClick={() => {
                setKind(tab.kind);
                setActive(null);
              }}
              className={clsx(
                'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                kind === tab.kind ? 'bg-ink text-canvas' : 'text-ink-muted hover:text-ink',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      }
    >
      <div className="flex flex-1 flex-col items-center gap-5 sm:flex-row">
        <Donut
          key={kind}
          slices={parts.map((part, index) => ({
            key: part.name,
            value: part.cents,
            color: SERIES[index] ?? SERIES[0],
          }))}
          label={`o que está aplicado, ${TABS.find((tab) => tab.kind === kind)?.label}`}
          size={148}
          active={active}
          onActive={setActive}
        >
          {shown && (
            <>
              <span className="max-w-24 truncate text-xs text-ink-muted">{shown.name}</span>
              <span className="text-lg font-extrabold tabular-nums">{share(shown.cents)}</span>
            </>
          )}
        </Donut>
        <ul
          aria-label={TABS.find((tab) => tab.kind === kind)?.label}
          className="w-full min-w-0 space-y-1"
        >
          {parts.map((part, index) => (
            <li
              key={part.name}
              tabIndex={0}
              onPointerEnter={() => setActive(part.name)}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(part.name)}
              onBlur={() => setActive(null)}
              className={clsx(
                'flex items-center justify-between gap-3 rounded-field px-2 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus',
                active === part.name && 'bg-raised',
              )}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-sm"
                  style={{ backgroundColor: SERIES[index] }}
                />
                <span className="truncate">{part.name}</span>
              </span>
              <span className="flex shrink-0 items-baseline gap-2">
                <span className="text-xs text-ink-muted tabular-nums">{share(part.cents)}</span>
                <span className="font-semibold tabular-nums">
                  <Money cents={part.cents} />
                </span>
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

/** Na última semana, "ontem" ou "há 3 dias"; antes disso, a data curta. */
function moveDay(civil: string): string {
  const today = toCivilDate();
  const days = (Date.parse(`${today}T12:00:00Z`) - Date.parse(`${civil}T12:00:00Z`)) / 86_400_000;
  return days >= 0 && days <= 7 ? formatRelativeDay(civil, today) : formatShortDate(civil);
}

/** As aplicações e os resgates do mês, com os três totais em cima. */
export function MonthCard({ month }: { readonly month: IInvestmentOverview['month'] }) {
  const { formatCents } = useMoneyFormat();
  return (
    <Panel title="aplicações e resgates do mês" conclusion={monthConclusion(month, formatCents)}>
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-ink-muted">aplicado</dt>
          <dd className="font-bold whitespace-nowrap tabular-nums">
            <Money cents={month.appliedCents} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">resgatado</dt>
          <dd className="font-bold whitespace-nowrap tabular-nums">
            <Money cents={month.withdrawnCents} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">imposto e IOF</dt>
          <dd className="font-bold whitespace-nowrap tabular-nums">
            <Money cents={month.chargesCents} />
          </dd>
        </div>
      </dl>
      {month.moves.length > 0 && (
        <ul aria-label="aplicações e resgates do mês" className="divide-y divide-line text-sm">
          {month.moves.map((move) => {
            const Icon = move.type === 'BUY' ? PlusIcon : MinusIcon;
            return (
              <li
                key={`${move.investmentId}-${move.type}-${move.date}-${move.amountCents}`}
                className="flex items-center gap-3 py-2.5"
              >
                <span
                  aria-hidden
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-raised"
                >
                  <Icon className="size-4" strokeWidth={2.4} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">
                    {move.type === 'BUY' ? 'aplicação' : 'resgate'} em {shortEntityName(move.name)}
                  </span>
                  <span className="block text-xs text-ink-muted">{moveDay(move.date)}</span>
                </span>
                <span className="font-bold whitespace-nowrap tabular-nums">
                  <Money
                    cents={move.type === 'BUY' ? move.amountCents : (move.netAmountCents ?? 0)}
                  />
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/**
 * As aplicações e os resgates que caem entre a primeira e a última foto, dos
 * ativos e dos resgatados: as marcas que explicam os saltos do saldo.
 */
function marksOf(overview: IInvestmentOverview): IProjectionMark[] {
  return [...overview.active, ...overview.closed].flatMap((investment) =>
    investment.transactions.flatMap((t): IProjectionMark[] =>
      t.type === 'BUY' || t.type === 'SELL'
        ? [
            {
              date: t.date,
              kind: t.type === 'BUY' ? 'in' : 'out',
              label: `${t.type === 'BUY' ? 'aplicou em' : 'resgatou de'} ${shortEntityName(investment.name)}`,
              cents: t.amountCents,
            },
          ]
        : [],
    ),
  );
}

/** O saldo de cada dia com foto, com as aplicações e os resgates marcados. */
export function EvolutionCard({ overview }: { readonly overview: IInvestmentOverview }) {
  const { formatCents, hidden } = useMoneyFormat();
  const points = overview.evolution;
  const first = points[0];
  const last = points.at(-1);
  if (!first || !last || points.length < 2) return null;
  const marks = marksOf(overview).filter((m) => m.date >= first.date && m.date <= last.date);
  return (
    <Panel
      title="evolução"
      conclusion={evolutionConclusion(points, formatCents)}
      axis={
        marks.length > 0
          ? 'o saldo de cada dia; as bolinhas são aplicações e resgates'
          : 'o saldo de cada dia, com as caixinhas'
      }
    >
      <ProjectionChart
        points={points}
        marks={marks}
        today={toCivilDate()}
        format={formatCents}
        axisFormat={hidden ? () => HIDDEN_MONEY : (cents) => formatCompactCents(cents)}
        label={`o saldo de ${formatShortDate(first.date)} a ${formatShortDate(last.date)}`}
      />
    </Panel>
  );
}
