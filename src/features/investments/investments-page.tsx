import { motion, useReducedMotion } from 'motion/react';
import { clsx } from 'clsx';
import { formatRelativeDay, plural, toCivilDate } from '@shared/lib/format';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { Reveal } from '@shared/ui/motion/reveal';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import {
  EmptyState,
  ErrorState,
  Loading,
  Skeleton,
  SkeletonKpi,
  SkeletonList,
} from '@shared/ui/states';
import {
  EvolutionCard,
  HoldingsCard,
  InvestmentKpis,
  MonthCard,
  WhereCard,
} from './investment-cards';
import {
  formatCivilDate,
  investmentRateLabel,
  shortEntityName,
  typeLabel,
} from './investment-labels';
import { type IActiveInvestment, type IClosedInvestment, type IReserve } from './investments-api';
import { useInvestments } from './use-investments';

/** Até quantos dias antes do vencimento ele vira aviso. */
const DUE_SOON_DAYS = 30;

const CARD = 'rounded-card border border-line bg-surface p-4 sm:p-5';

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

const meaningOf = (cents: number): 'good' | 'bad' | undefined =>
  cents > 0 ? 'good' : cents < 0 ? 'bad' : undefined;

function daysUntil(civil: string, today: string): number {
  return (Date.parse(`${civil}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000;
}

function ActiveCard({ investment }: { readonly investment: IActiveInvestment }) {
  const today = toCivilDate();
  const dueSoon =
    investment.dueDate !== null &&
    daysUntil(investment.dueDate, today) >= 0 &&
    daysUntil(investment.dueDate, today) <= DUE_SOON_DAYS;
  const details = [
    kindOf(investment),
    investmentRateLabel(investment),
    institutionOf(investment),
    investment.dueDate && !dueSoon && `vence em ${formatCivilDate(investment.dueDate)}`,
  ].filter(Boolean);
  const share =
    investment.profitCents !== null && investment.investedCents
      ? (investment.profitCents / investment.investedCents) * 100
      : null;
  return (
    <li className={clsx(CARD, 'flex flex-col gap-3')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{shortEntityName(investment.name)}</p>
          <p className="text-xs text-ink-muted">{details.join(' · ')}</p>
        </div>
        {dueSoon && investment.dueDate && (
          <StatusBadge status="attention">
            vence {formatRelativeDay(investment.dueDate, today)}
          </StatusBadge>
        )}
      </div>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <Money cents={investment.balanceCents} size="card" className="whitespace-nowrap" />
        {investment.profitCents === null ? (
          <span className="text-xs text-ink-muted">rendimento não informado</span>
        ) : (
          <span className="flex items-baseline gap-1.5 text-sm font-semibold whitespace-nowrap">
            <Money
              cents={investment.profitCents}
              signed
              meaning={meaningOf(investment.profitCents)}
            />
            {share !== null && (
              <span className="text-xs text-ink-muted tabular-nums">
                {share.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%
              </span>
            )}
          </span>
        )}
      </div>
    </li>
  );
}

function ReserveCard({ reserve }: { readonly reserve: IReserve }) {
  const rate = investmentRateLabel({ ...reserve, fixedAnnualRate: null });
  const details = [rate, reserve.institution ? shortEntityName(reserve.institution) : null].filter(
    Boolean,
  );
  return (
    <li className={clsx(CARD, 'flex items-center justify-between gap-3')}>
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

function ClosedCard({ investment }: { readonly investment: IClosedInvestment }) {
  const { formatCents } = useMoneyFormat();
  const details = [
    kindOf(investment),
    investmentRateLabel(investment),
    institutionOf(investment),
    investment.closedOn && `resgatado em ${formatCivilDate(investment.closedOn)}`,
    investment.days !== null && investment.days >= 0 && plural(investment.days, 'dia', 'dias'),
  ].filter(Boolean);
  return (
    <li className={clsx(CARD, 'flex flex-col gap-2 bg-surface/60')}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink-muted">
            {shortEntityName(investment.name)}
          </p>
          <p className="text-xs text-ink-muted">{details.join(' · ')}</p>
        </div>
        {investment.profitCents !== null && (
          <span className="text-sm font-bold whitespace-nowrap">
            <Money
              cents={investment.profitCents}
              signed
              meaning={meaningOf(investment.profitCents)}
            />
          </span>
        )}
      </div>
      <p className="text-xs text-ink-muted tabular-nums">
        {investment.investedCents !== null
          ? `aplicou ${formatCents(investment.investedCents)}, voltou ${formatCents(investment.receivedCents)}`
          : `voltou ${formatCents(investment.receivedCents)}; a aplicação é mais antiga que o histórico do banco`}
        {investment.chargesCents > 0 &&
          `, com ${formatCents(investment.chargesCents)} de imposto e IOF`}
      </p>
      {investment.investedCents !== null &&
        investment.investedCents > 0 &&
        investment.profitCents !== null &&
        investment.profitCents > 0 && (
          <Meter
            value={investment.profitCents}
            max={investment.investedCents}
            label="lucro sobre o aplicado"
            size="sm"
          />
        )}
    </li>
  );
}

/** O que está aplicado nos bancos conectados, quanto rende e o que já foi resgatado. */
export function InvestmentsPage() {
  const reduce = useReducedMotion();
  const query = useInvestments();
  const data = query.data;
  const holding = data ? data.active.length > 0 || data.reserves.length > 0 : false;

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
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-72 rounded-[2rem] sm:col-span-2 xl:row-span-2 xl:h-auto" />
            <SkeletonKpi />
            <SkeletonKpi />
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
          <SkeletonList rows={3} />
        </Loading>
      )}
      {query.isError && (
        <ErrorState title="Não foi possível carregar os investimentos." onRetry={query.refetch} />
      )}

      {data && (
        <>
          {/*
            Em cima, o destaque e os 4 números. No `xl`, o destaque ocupa duas
            linhas, a altura dos números em 2×2 ao lado.
          */}
          <motion.div
            variants={FIRST_LOAD}
            initial={reduce ? false : 'hidden'}
            animate="shown"
            className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <HoldingsCard overview={data} className="rounded-[2rem] sm:col-span-2 xl:row-span-2" />
            <InvestmentKpis overview={data} />
          </motion.div>

          {data.evolution.length >= 2 && (
            <Reveal>
              <EvolutionCard overview={data} />
            </Reveal>
          )}

          {holding ? (
            <Reveal className="grid gap-4 lg:grid-cols-2">
              <WhereCard overview={data} />
              <MonthCard month={data.month} />
            </Reveal>
          ) : (
            <>
              <EmptyState
                title={
                  <>
                    nenhum investimento ativo agora.
                    {data.closed.length > 0 && ' Os já resgatados estão logo abaixo.'}
                  </>
                }
              />
              <Reveal>
                <MonthCard month={data.month} />
              </Reveal>
            </>
          )}

          {data.active.length > 0 && (
            <Reveal className="space-y-2">
              <h2 className="font-bold">aplicados agora</h2>
              <ul aria-label="investimentos ativos" className="grid gap-3 lg:grid-cols-2">
                {data.active.map((investment) => (
                  <ActiveCard key={investment.id} investment={investment} />
                ))}
              </ul>
            </Reveal>
          )}
          {data.reserves.length > 0 && (
            <Reveal className="space-y-2">
              <div>
                <h2 className="font-bold">caixinhas</h2>
                <p className="text-xs text-ink-muted">
                  dinheiro separado dentro da conta. Rende à parte e não aparece no saldo dela.
                </p>
              </div>
              <ul aria-label="caixinhas" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {data.reserves.map((reserve) => (
                  <ReserveCard key={reserve.id} reserve={reserve} />
                ))}
              </ul>
            </Reveal>
          )}
          {data.closed.length > 0 && (
            <Reveal className="space-y-2">
              <h2 className="font-bold">resgatados</h2>
              <ul aria-label="investimentos resgatados" className="grid gap-3 lg:grid-cols-2">
                {data.closed.map((investment) => (
                  <ClosedCard key={investment.id} investment={investment} />
                ))}
              </ul>
            </Reveal>
          )}
        </>
      )}
    </section>
  );
}
