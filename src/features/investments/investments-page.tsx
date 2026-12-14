import { clsx } from 'clsx';
import { formatShortDate, plural } from '@shared/lib/format';
import { SegmentedBar, Sparkline } from '@shared/ui/charts';
import {
  formatCivilDate,
  investmentRateLabel,
  shortEntityName,
  typeLabel,
} from './investment-labels';
import {
  type IActiveInvestment,
  type IClosedInvestment,
  type IInvestmentOverview,
  type IReserve,
} from './investments-api';
import { useInvestments } from './use-investments';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import {
  EmptyState,
  ErrorState,
  Loading,
  SkeletonChart,
  SkeletonKpi,
  SkeletonList,
} from '@shared/ui/states';

const SERIES = ['bg-series-1', 'bg-series-2', 'bg-series-3', 'bg-series-4'] as const;

function Stat({
  label,
  value,
  hint,
  tone,
}: {
  readonly label: string;
  readonly value: string;
  readonly hint?: string;
  readonly tone?: 'positive' | 'negative';
}) {
  return (
    <div className="rounded-card border border-line bg-surface p-4 sm:p-5">
      <p className="text-xs font-semibold text-ink-muted">{label}</p>
      <p
        className={clsx(
          'mt-1 text-xl font-extrabold tracking-tight whitespace-nowrap tabular-nums sm:text-2xl',
          tone === 'positive' && 'text-positive',
          tone === 'negative' && 'text-negative',
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

function toneOf(cents: number | null): 'positive' | 'negative' | undefined {
  if (cents === null || cents === 0) return undefined;
  return cents > 0 ? 'positive' : 'negative';
}

/** No máximo 4 partes: da quarta em diante, tudo vira "outros". */
function foldParts(parts: readonly { readonly name: string; readonly cents: number }[]) {
  if (parts.length <= SERIES.length) return parts;
  const head = parts.slice(0, SERIES.length - 1);
  const rest = parts.slice(SERIES.length - 1).reduce((sum, part) => sum + part.cents, 0);
  return [...head, { name: 'outros', cents: rest }];
}

function Split({
  title,
  parts,
}: {
  readonly title: string;
  readonly parts: readonly { readonly name: string; readonly cents: number }[];
}) {
  const folded = foldParts(parts);
  return (
    <section
      aria-label={title}
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="font-bold">{title}</h2>
      <SegmentedBar
        label={title}
        segments={folded.map((part, index) => ({
          key: part.name,
          value: part.cents,
          className: SERIES[index] ?? SERIES[0],
        }))}
      />
      <dl className="space-y-1.5 text-sm">
        {folded.map((part, index) => (
          <div key={part.name} className="flex items-center justify-between gap-3">
            <dt className="flex min-w-0 items-center gap-2 text-ink-muted">
              <span aria-hidden className={`size-2.5 shrink-0 rounded-sm ${SERIES[index]}`} />
              <span className="truncate">{part.name}</span>
            </dt>
            <dd className="font-semibold tabular-nums">
              <Money cents={part.cents} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function Evolution({ overview }: { readonly overview: IInvestmentOverview }) {
  const { formatCents } = useMoneyFormat();
  const points = overview.evolution;
  const first = points[0];
  const last = points.at(-1);
  return (
    <section
      aria-label="evolução"
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="font-bold">evolução</h2>
      {first && last && points.length >= 2 ? (
        <>
          <Sparkline
            values={points.map((point) => point.cents)}
            label={`saldo investido de ${formatShortDate(first.date)} a ${formatShortDate(last.date)}: de ${formatCents(first.cents)} para ${formatCents(last.cents)}`}
            className="h-24 text-series-1"
          />
          <div className="flex justify-between text-xs text-ink-muted tabular-nums">
            <span>{formatShortDate(first.date)}</span>
            <span>{formatShortDate(last.date)}</span>
          </div>
        </>
      ) : (
        <p className="text-sm text-ink-muted">
          a evolução aparece a partir do segundo dia de sincronização: o banco só informa o saldo de
          agora, e o Dindin guarda uma foto por dia.
        </p>
      )}
    </section>
  );
}

function MonthMoves({ month }: { readonly month: IInvestmentOverview['month'] }) {
  return (
    <section
      aria-label="este mês"
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      <h2 className="font-bold">este mês</h2>
      <dl className="grid grid-cols-3 gap-3 text-sm">
        <div>
          <dt className="text-ink-muted">aplicado</dt>
          <dd className="font-bold tabular-nums">
            <Money cents={month.appliedCents} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">resgatado</dt>
          <dd className="font-bold tabular-nums">
            <Money cents={month.withdrawnCents} />
          </dd>
        </div>
        <div>
          <dt className="text-ink-muted">imposto e IOF</dt>
          <dd className="font-bold tabular-nums">
            <Money cents={month.chargesCents} />
          </dd>
        </div>
      </dl>
      {month.moves.length === 0 ? (
        <p className="text-sm text-ink-muted">nenhuma aplicação ou resgate este mês.</p>
      ) : (
        <ul aria-label="aplicações e resgates do mês" className="divide-y divide-line text-sm">
          {month.moves.map((move) => (
            <li
              key={`${move.investmentId}-${move.type}-${move.date}-${move.amountCents}`}
              className="flex items-center justify-between gap-3 py-2"
            >
              <span className="min-w-0 truncate">
                {formatShortDate(move.date)} · {move.type === 'BUY' ? 'aplicação' : 'resgate'} em{' '}
                {shortEntityName(move.name)}
              </span>
              <span className="font-semibold whitespace-nowrap tabular-nums">
                <Money
                  cents={move.type === 'BUY' ? move.amountCents : (move.netAmountCents ?? 0)}
                />
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface INamed {
  readonly name: string;
  readonly subtype: string | null;
  readonly type: string;
  readonly institution: string | null;
}

/** O tipo, a não ser que o nome já comece com ele (`CDB Nu Financeira`). */
function kindOf(investment: INamed): string | null {
  const kind = typeLabel(investment.subtype ?? investment.type);
  return shortEntityName(investment.name).toLowerCase().startsWith(kind.toLowerCase())
    ? null
    : kind;
}

function institutionOf(investment: INamed): string | null {
  return investment.institution ? shortEntityName(investment.institution) : null;
}

function ActiveRow({ investment }: { readonly investment: IActiveInvestment }) {
  const { formatSignedCents } = useMoneyFormat();
  const rate = investmentRateLabel(investment);
  const details = [
    kindOf(investment),
    rate,
    institutionOf(investment),
    investment.dueDate && `vence em ${formatCivilDate(investment.dueDate)}`,
  ].filter(Boolean);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{shortEntityName(investment.name)}</p>
        <p className="text-xs text-ink-muted">{details.join(' · ')}</p>
      </div>
      <div className="text-right">
        <p className="font-bold whitespace-nowrap tabular-nums">
          <Money cents={investment.balanceCents} />
        </p>
        <p
          className={clsx(
            'text-xs whitespace-nowrap tabular-nums',
            toneOf(investment.profitCents) === 'positive' && 'text-positive',
            toneOf(investment.profitCents) === 'negative' && 'text-negative',
            investment.profitCents === null && 'text-ink-muted',
          )}
        >
          {investment.profitCents === null
            ? 'rendimento não informado'
            : `${formatSignedCents(investment.profitCents)} de rendimento`}
        </p>
      </div>
    </li>
  );
}

function ReserveRow({ reserve }: { readonly reserve: IReserve }) {
  const rate = investmentRateLabel({ ...reserve, fixedAnnualRate: null });
  const details = [rate, reserve.institution ? shortEntityName(reserve.institution) : null].filter(
    Boolean,
  );
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{reserve.name ?? 'caixinha sem nome'}</p>
        {details.length > 0 && <p className="text-xs text-ink-muted">{details.join(' · ')}</p>}
      </div>
      <p className="font-bold whitespace-nowrap tabular-nums">
        <Money cents={reserve.balanceCents} />
      </p>
    </li>
  );
}

/** `2 investimentos ativos e 1 caixinha`. */
function holdingsHint(overview: IInvestmentOverview): string {
  const investments = plural(overview.active.length, 'investimento ativo', 'investimentos ativos');
  if (overview.reserves.length === 0) return investments;
  const reserves = plural(overview.reserves.length, 'caixinha', 'caixinhas');
  return overview.active.length === 0 ? reserves : `${investments} e ${reserves}`;
}

function ClosedRow({ investment }: { readonly investment: IClosedInvestment }) {
  const { formatCents } = useMoneyFormat();
  const rate = investmentRateLabel(investment);
  const details = [
    kindOf(investment),
    rate,
    institutionOf(investment),
    investment.closedOn && `resgatado em ${formatCivilDate(investment.closedOn)}`,
    investment.days !== null && investment.days >= 0 && plural(investment.days, 'dia', 'dias'),
  ].filter(Boolean);
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-semibold">{shortEntityName(investment.name)}</p>
        <p className="text-xs text-ink-muted">{details.join(' · ')}</p>
        <p className="text-xs text-ink-muted tabular-nums">
          {investment.investedCents !== null
            ? `aplicou ${formatCents(investment.investedCents)}, voltou ${formatCents(investment.receivedCents)}`
            : `voltou ${formatCents(investment.receivedCents)}; a aplicação é mais antiga que o histórico do banco`}
          {investment.chargesCents > 0 &&
            `, com ${formatCents(investment.chargesCents)} de imposto e IOF`}
        </p>
      </div>
      {investment.profitCents !== null && (
        <p
          className={clsx(
            'text-sm font-bold whitespace-nowrap tabular-nums',
            toneOf(investment.profitCents) === 'positive' && 'text-positive',
            toneOf(investment.profitCents) === 'negative' && 'text-negative',
          )}
        >
          <Money cents={investment.profitCents} signed />
        </p>
      )}
    </li>
  );
}

function profitHint(
  overview: IInvestmentOverview,
  formatCents: (cents: number) => string,
): string | undefined {
  if (overview.active.length === 0) return undefined;
  if (overview.profitKnown === 'NONE') return 'o banco não informa o valor aplicado';
  const base = `sobre ${formatCents(overview.investedCents)} aplicados`;
  return overview.profitKnown === 'SOME' ? `${base}, em parte dos investimentos` : base;
}

/** O que está aplicado nos bancos conectados, quanto rende e o que já foi resgatado. */
export function InvestmentsPage() {
  const { formatCents, formatSignedCents } = useMoneyFormat();
  const query = useInvestments();
  const data = query.data;

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold tracking-tight">investimentos</h1>
        <p className="text-ink-muted">
          o que está aplicado nos bancos conectados. Atualiza a cada sincronização.
        </p>
      </div>

      {query.isPending && (
        <Loading label="carregando os investimentos">
          <div className="grid gap-4 sm:grid-cols-3">
            <SkeletonKpi />
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
          <SkeletonChart />
          <SkeletonList rows={3} />
        </Loading>
      )}
      {query.isError && (
        <ErrorState title="Não foi possível carregar os investimentos." onRetry={query.refetch} />
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat
              label="investido agora"
              value={formatCents(data.totalCents)}
              hint={holdingsHint(data)}
            />
            <Stat
              label="rendimento"
              value={data.profitKnown === 'NONE' ? '—' : formatSignedCents(data.profitCents)}
              hint={profitHint(data, formatCents)}
              tone={data.profitKnown === 'NONE' ? undefined : toneOf(data.profitCents)}
            />
            <Stat
              label={
                data.yieldSince
                  ? `rendeu desde ${formatShortDate(data.yieldSince.from)}`
                  : 'rendeu no período'
              }
              value={data.yieldSince ? formatSignedCents(data.yieldSince.cents) : '—'}
              hint={
                data.yieldSince ? 'sem contar o que entrou e saiu' : 'precisa de dois dias de fotos'
              }
              tone={data.yieldSince ? toneOf(data.yieldSince.cents) : undefined}
            />
            <Stat
              label="lucro dos resgatados"
              value={formatSignedCents(data.realized.profitCents)}
              hint={
                data.realized.chargesCents > 0
                  ? `${formatCents(data.realized.chargesCents)} de imposto e IOF`
                  : undefined
              }
              tone={toneOf(data.realized.profitCents)}
            />
          </div>

          {data.active.length === 0 && data.reserves.length === 0 ? (
            <EmptyState
              title={
                <>
                  nenhum investimento ativo agora.
                  {data.closed.length > 0 && ' Os já resgatados estão logo abaixo.'}
                </>
              }
            />
          ) : (
            <>
              <div className="grid gap-3 lg:grid-cols-2">
                <Split
                  title="por tipo"
                  parts={data.byType.map((part) => ({
                    name: typeLabel(part.key),
                    cents: part.cents,
                  }))}
                />
                <Split
                  title="por banco"
                  parts={data.byInstitution.map((part) => ({
                    name: shortEntityName(part.name),
                    cents: part.cents,
                  }))}
                />
              </div>
              {data.active.length > 0 && (
                <section className="space-y-1 rounded-card border border-line bg-surface p-5">
                  <h2 className="font-bold">aplicados agora</h2>
                  <ul aria-label="investimentos ativos" className="divide-y divide-line">
                    {data.active.map((investment) => (
                      <ActiveRow key={investment.id} investment={investment} />
                    ))}
                  </ul>
                </section>
              )}
              {data.reserves.length > 0 && (
                <section className="space-y-1 rounded-card border border-line bg-surface p-5">
                  <h2 className="font-bold">caixinhas</h2>
                  <p className="text-xs text-ink-muted">
                    dinheiro separado dentro da conta. Rende à parte e não aparece no saldo dela.
                  </p>
                  <ul aria-label="caixinhas" className="divide-y divide-line">
                    {data.reserves.map((reserve) => (
                      <ReserveRow key={reserve.id} reserve={reserve} />
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}

          <div className="grid gap-3 lg:grid-cols-2">
            <Evolution overview={data} />
            <MonthMoves month={data.month} />
          </div>

          {data.closed.length > 0 && (
            <section className="space-y-1 rounded-card border border-line bg-surface p-5">
              <h2 className="font-bold">resgatados</h2>
              <ul aria-label="investimentos resgatados" className="divide-y divide-line">
                {data.closed.map((investment) => (
                  <ClosedRow key={investment.id} investment={investment} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </section>
  );
}
