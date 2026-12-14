import { Link } from 'react-router';
import { formatMonth, formatShortDate } from '@shared/lib/format';
import { Badge } from '@shared/ui/badge';
import { type ICard, type IBillSummary, cardLabel } from './cards-api';
import { billStatus } from './bill-labels';
import { useCards } from './use-cards';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { EmptyState, ErrorState, Loading, SkeletonKpi } from '@shared/ui/states';

function LimitBar({ card }: { readonly card: ICard }) {
  if (card.limitCents === null || card.usedCents === null || card.limitCents <= 0) return null;
  const used = Math.min(100, Math.max(0, (card.usedCents / card.limitCents) * 100));
  return (
    <div className="space-y-1.5">
      <div
        role="meter"
        aria-label={`limite usado de ${cardLabel(card)}`}
        aria-valuemin={0}
        aria-valuemax={card.limitCents}
        aria-valuenow={card.usedCents}
        className="h-2 overflow-hidden rounded-full bg-raised"
      >
        <div className="h-full rounded-full bg-brand" style={{ width: `${used}%` }} />
      </div>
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
        <span className="block text-xs text-ink-muted">vence {formatShortDate(bill.dueDate)}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <span className="font-bold tabular-nums">
          <Money cents={bill.totalCents} />
        </span>
        <Badge tone={status.tone}>{maskMoney(status.label)}</Badge>
      </span>
    </Link>
  );
}

function CardTile({ card }: { readonly card: ICard }) {
  return (
    <li className="space-y-4 rounded-card border border-line bg-surface p-5">
      <div>
        <h2 className="font-bold">{cardLabel(card)}</h2>
        {card.institution && <p className="text-sm text-ink-muted">{card.institution}</p>}
      </div>
      <LimitBar card={card} />
      <div className="-mx-3 space-y-1">
        {card.openBill && <BillLink card={card} bill={card.openBill} title="aberta" />}
        {card.lastClosedBill && <BillLink card={card} bill={card.lastClosedBill} title="fechada" />}
      </div>
    </li>
  );
}

export function CardsPage() {
  const cards = useCards();

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">cartões</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          a fatura fechada vem do banco. a aberta e as futuras somam os lançamentos, com as parcelas
          que ainda vão cair.
        </p>
      </div>
      {cards.isPending && (
        <Loading label="carregando os cartões">
          <div className="grid gap-4 sm:grid-cols-2">
            <SkeletonKpi />
            <SkeletonKpi />
          </div>
        </Loading>
      )}
      {cards.isError && (
        <ErrorState title="Não foi possível carregar os cartões." onRetry={cards.refetch} />
      )}
      {cards.isSuccess && cards.data.length === 0 && (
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
      {cards.isSuccess && cards.data.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {cards.data.map((card) => (
            <CardTile key={card.id} card={card} />
          ))}
        </ul>
      )}
    </section>
  );
}
