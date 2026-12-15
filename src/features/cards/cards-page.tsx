import { clsx } from 'clsx';
import { Link } from 'react-router';
import { motion, useReducedMotion } from 'motion/react';
import { formatMonth } from '@shared/lib/format';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { Reveal } from '@shared/ui/motion/reveal';
import { StatusBadge } from '@shared/ui/status-badge';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { EmptyState, ErrorState, Loading, Skeleton, SkeletonKpi } from '@shared/ui/states';
import { billStatus, LIMIT_THRESHOLDS } from './bill-labels';
import { CardArt } from './card-art';
import { cardColorOf } from './card-color';
import { cardTotals, nextDueOf } from './card-totals';
import { CardKpis, ToPayCard } from './cards-overview';
import { type ICard, type IBillSummary, cardLabel } from './cards-api';
import { useCards } from './use-cards';

function Limit({ card }: { readonly card: ICard }) {
  if (card.limitCents === null || card.usedCents === null || card.limitCents <= 0) return null;
  return (
    <div className="space-y-1.5">
      <Meter
        value={card.usedCents}
        max={card.limitCents}
        label={`limite usado de ${cardLabel(card)}`}
        thresholds={LIMIT_THRESHOLDS}
      />
      <p className="flex flex-wrap justify-between gap-x-3 text-xs text-ink-muted">
        <span className="whitespace-nowrap">
          usado <Money cents={card.usedCents} />
        </span>
        <span>
          <span className="whitespace-nowrap">
            disponível <Money cents={card.availableCents ?? 0} />
          </span>{' '}
          <span className="whitespace-nowrap">
            de <Money cents={card.limitCents} />
          </span>
        </span>
      </p>
    </div>
  );
}

function BillLink({
  card,
  bill,
  title,
}: {
  readonly card: ICard;
  readonly bill: IBillSummary;
  readonly title: string;
}) {
  const { maskMoney } = useMoneyFormat();
  const status = billStatus(bill);
  return (
    <Link
      to={`/cartoes/${card.id}/${bill.month}`}
      className="flex items-center justify-between gap-3 rounded-field px-3 py-2.5 transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus"
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold">
          {title} · {formatMonth(bill.month)}
        </span>
        <span className="block text-xs text-ink-muted">
          <StatusBadge status={status.status}>{maskMoney(status.label)}</StatusBadge>
        </span>
      </span>
      <span className="shrink-0 font-bold whitespace-nowrap tabular-nums">
        <Money cents={bill.totalCents} />
      </span>
    </Link>
  );
}

/**
 * Um cartão da lista. Com a cor do banco, o tile inteiro fica na cor, como o
 * cartão de plástico, e o limite e as faturas vão num painel translúcido por
 * cima, para os tons do app (limiares, selos) continuarem lendo. Sem cor, neutro.
 */
function CardTile({ card }: { readonly card: ICard }) {
  const bank = cardColorOf(card);
  return (
    <li
      data-bank-color={bank?.color}
      className={clsx(
        'flex flex-col gap-5 rounded-card p-5 md:flex-row',
        bank ? 'shadow-sm' : 'border border-line bg-surface',
      )}
      style={bank ? { backgroundColor: bank.color } : undefined}
    >
      <div className="md:w-56 md:shrink-0">
        <CardArt card={card} />
      </div>
      <div
        className={clsx(
          'flex min-w-0 flex-1 flex-col justify-between gap-4',
          bank && 'rounded-field bg-surface/90 p-4 text-ink backdrop-blur-sm',
        )}
      >
        <Limit card={card} />
        <div className="-mx-3 grid gap-1 lg:grid-cols-2">
          {card.openBill && <BillLink card={card} bill={card.openBill} title="aberta" />}
          {card.lastClosedBill && (
            <BillLink card={card} bill={card.lastClosedBill} title="fechada" />
          )}
        </div>
      </div>
    </li>
  );
}

export function CardsPage() {
  const reduce = useReducedMotion();
  const cards = useCards();
  const list = cards.data ?? [];
  const totals = cardTotals(list);
  // O cartão cuja fatura vence primeiro vem primeiro.
  const ordered = [...list].sort(
    (a, b) => nextDueOf(a).localeCompare(nextDueOf(b)) || a.name.localeCompare(b.name),
  );

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">cartões</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          a fatura fechada vem do banco. a aberta e as futuras somam os lançamentos, com as parcelas
          que ainda vão cair.
        </p>
      </div>
      {cards.isPending && (
        <Loading label="carregando os cartões">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-72 rounded-[2rem] sm:col-span-2 xl:row-span-2 xl:h-auto" />
            <SkeletonKpi />
            <SkeletonKpi />
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
        </Loading>
      )}
      {cards.isError && (
        <ErrorState title="Não foi possível carregar os cartões." onRetry={cards.refetch} />
      )}
      {cards.isSuccess && list.length === 0 && (
        <EmptyState
          title={
            <>
              nenhum cartão ainda. conecte um banco em{' '}
              <Link to="/conexoes" className="font-semibold text-ink underline underline-offset-4">
                conexões
              </Link>
              .
            </>
          }
        />
      )}
      {cards.isSuccess && list.length > 0 && (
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
            <ToPayCard totals={totals} className="rounded-[2rem] sm:col-span-2 xl:row-span-2" />
            <CardKpis totals={totals} />
          </motion.div>
          <Reveal>
            <ul aria-label="cartões" className="grid gap-4 2xl:grid-cols-2">
              {ordered.map((card) => (
                <CardTile key={card.id} card={card} />
              ))}
            </ul>
          </Reveal>
        </>
      )}
    </section>
  );
}
