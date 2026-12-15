import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import { clsx } from 'clsx';
import { formatMonth, formatShortDate, formatShortMonth, toCivilDate } from '@shared/lib/format';
import { Badge } from '@shared/ui/badge';
import { StatusBadge } from '@shared/ui/status-badge';
import { AnnotationChips } from '@features/classification/annotation-chips';
import { type ICategory } from '@features/classification/classification-api';
import { NEUTRAL_CLASSIFICATIONS } from '@features/classification/classification-labels';
import { useCategories } from '@features/classification/use-classification';
import { type IBillDetail, type IBillItem, type IPurchase, cardLabel } from './cards-api';
import { BILL_STATE_LABEL, CHARGE_LABEL, billStatus } from './bill-labels';
import { PeopleBadges } from '@features/people/people-badges';
import { isSplittable } from '@features/people/people-labels';
import { type IPerson } from '@features/people/people-api';
import { SplitEditor } from '@features/people/split-editor';
import { usePeople } from '@features/people/use-people';
import { PurchaseTimeline } from './purchase-timeline';
import { useBill, useBills } from './use-cards';
import { Money } from '@shared/ui/money';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { EmptyState, ErrorState, Loading, SkeletonKpi, SkeletonList } from '@shared/ui/states';

const CURRENT_YEAR = toCivilDate().slice(0, 4);

function MonthStrip({ cardId, month }: { readonly cardId: string; readonly month: string }) {
  const bills = useBills(cardId);
  const navRef = useRef<HTMLElement>(null);
  const ready = bills.isSuccess;
  // A faixa abre na fatura que está na tela, não na mais velha.
  useEffect(() => {
    const nav = navRef.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current) return;
    nav.scrollLeft = current.offsetLeft - (nav.clientWidth - current.offsetWidth) / 2;
  }, [ready, month]);
  if (!ready) return null;
  // Da mais velha para a mais nova, como um calendário.
  const ordered = [...bills.data.bills].reverse();
  return (
    <nav ref={navRef} aria-label="faturas" className="relative -mx-4 overflow-x-auto px-4">
      <ul className="flex gap-1.5 pb-1">
        {ordered.map((bill) => (
          <li key={bill.month}>
            <Link
              to={`/cartoes/${cardId}/${bill.month}`}
              aria-current={bill.month === month ? 'page' : undefined}
              className={clsx(
                'flex flex-col items-center rounded-field px-3 py-1.5 text-xs whitespace-nowrap transition-colors',
                bill.month === month ? 'bg-brand text-on-brand' : 'text-ink-muted hover:bg-raised',
              )}
            >
              <span className="font-semibold">{formatShortMonth(bill.month, CURRENT_YEAR)}</span>
              <span className="tabular-nums">
                <Money cents={bill.totalCents} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Summary({ detail }: { readonly detail: IBillDetail }) {
  const { formatCents, maskMoney } = useMoneyFormat();
  const { bill } = detail;
  const status = billStatus(bill);
  const notes: Record<typeof bill.state, string> = {
    CLOSED:
      bill.source === 'BANK'
        ? 'fechada pelo banco: o total é o dele.'
        : 'já fechou, mas o banco ainda não mandou: o total é a soma dos lançamentos.',
    OPEN: 'em andamento: a soma do que entrou até agora, mais as parcelas que vão cair nela.',
    FUTURE: 'o que já está lançado ou projetado para esta fatura.',
  };
  const extra = bill.source === 'BANK' ? bill.totalCents - bill.itemsCents : 0;
  return (
    <section
      aria-label="resumo da fatura"
      className="space-y-3 rounded-card border border-line bg-surface p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Badge>{BILL_STATE_LABEL[bill.state]}</Badge>
        {bill.state === 'CLOSED' && (
          <StatusBadge status={status.status}>{maskMoney(status.label)}</StatusBadge>
        )}
      </div>
      <p className="text-4xl font-extrabold tracking-tight tabular-nums">
        <Money cents={bill.totalCents} />
      </p>
      <p className="text-sm text-ink-muted">
        fecha {formatShortDate(bill.closeDate)} · vence {formatShortDate(bill.dueDate)}
        {bill.minimumCents !== null && ` · mínimo ${formatCents(bill.minimumCents)}`}
      </p>
      <p className="text-sm text-ink-muted">{notes[bill.state]}</p>
      {bill.charges.length > 0 && (
        <ul aria-label="encargos" className="text-sm text-ink-muted">
          {bill.charges.map((charge) => (
            <li key={charge.type}>
              {CHARGE_LABEL[charge.type] ?? charge.type}: <Money cents={charge.amountCents} />
            </li>
          ))}
        </ul>
      )}
      {extra !== 0 && (
        <p className="text-sm text-ink-muted">
          os lançamentos somam {formatCents(bill.itemsCents)}; a diferença de{' '}
          {formatCents(Math.abs(extra))} são encargos e ajustes do banco.
        </p>
      )}
    </section>
  );
}

/** Uma assinatura que ainda vai cobrar nesta fatura. Some quando a cobrança chega. */
function ExpectedRow({ item }: { readonly item: Extract<IBillItem, { kind: 'EXPECTED' }> }) {
  return (
    <li className="bg-raised/40 px-5 py-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex items-center gap-2 font-semibold">
            <span className="truncate">{item.description}</span>
            <Badge>assinatura prevista</Badge>
          </p>
          <p className="text-sm text-ink-muted">esperada em {formatShortDate(item.date)}</p>
        </div>
        <p className="shrink-0 font-bold whitespace-nowrap text-ink-muted tabular-nums">
          <Money cents={item.amountCents} signed />
        </p>
      </div>
    </li>
  );
}

function ItemRow({
  item,
  purchase,
  categories,
  people,
  month,
}: {
  readonly item: Exclude<IBillItem, { kind: 'EXPECTED' }>;
  readonly purchase: IPurchase | undefined;
  readonly categories: readonly ICategory[];
  readonly people: readonly IPerson[];
  readonly month: string;
}) {
  const [open, setOpen] = useState(false);
  const [splitting, setSplitting] = useState(false);
  const projected = item.kind === 'PROJECTED';
  const description = projected ? item.description : item.movement.description;
  const amountCents = projected ? item.amountCents : item.movement.amountCents;
  const installment = projected ? item.installment : item.movement.installment;
  const neutral =
    !projected && NEUTRAL_CLASSIFICATIONS.has(item.movement.annotation.classification);
  return (
    <li className={clsx('px-5 py-4', projected && 'bg-raised/40')}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex items-center gap-2 font-semibold">
            <span className="truncate">{description}</span>
            {projected && <Badge>projetada</Badge>}
            {!projected && item.movement.status === 'PENDING' && (
              <Badge tone="brand">pendente</Badge>
            )}
          </p>
          <p className="text-sm text-ink-muted">
            {!projected && formatShortDate(item.movement.date)}
            {!projected && installment && ' · '}
            {installment &&
              (purchase ? (
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpen((value) => !value)}
                  className="underline decoration-dotted underline-offset-4 hover:text-ink"
                >
                  parcela {installment.number}/{installment.total}
                </button>
              ) : (
                `parcela ${installment.number}/${installment.total}`
              ))}
          </p>
          {!projected && (
            <div className="flex flex-wrap items-center gap-1.5">
              <AnnotationChips
                annotation={item.movement.annotation}
                category={categories.find((c) => c.id === item.movement.annotation.categoryId)}
              />
              <PeopleBadges
                annotation={item.movement.annotation}
                split={item.movement.split}
                people={people}
              />
              {isSplittable(item.movement.annotation) && (
                <button
                  type="button"
                  aria-expanded={splitting}
                  aria-label={`Ratear ${item.movement.description}`}
                  onClick={() => setSplitting(!splitting)}
                  className="rounded-full px-2 py-0.5 text-xs font-semibold text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink"
                >
                  ratear
                </button>
              )}
            </div>
          )}
          {projected && purchase?.split && <PeopleBadges split={purchase.split} people={people} />}
        </div>
        <p
          className={clsx(
            'shrink-0 font-bold whitespace-nowrap tabular-nums',
            projected || neutral
              ? 'text-ink-muted'
              : amountCents > 0
                ? 'text-positive'
                : 'text-ink',
          )}
        >
          <Money cents={amountCents} signed />
        </p>
      </div>
      {open && purchase && (
        <div className="mt-3">
          <PurchaseTimeline purchase={purchase} currentMonth={month} currentYear={CURRENT_YEAR} />
        </div>
      )}
      {splitting && !projected && (
        <SplitEditor
          target={{
            movementId: item.movement.id,
            description: item.movement.description,
            totalCents: Math.abs(
              item.movement.purchase?.estimatedTotalCents ?? item.movement.amountCents,
            ),
            installments: item.movement.purchase?.totalInstallments ?? null,
            current: item.movement.split,
          }}
          onClose={() => setSplitting(false)}
        />
      )}
    </li>
  );
}

export function BillPage() {
  const { cardId = '', month = '' } = useParams();
  const bill = useBill(cardId, month);
  const categories = useCategories();
  const people = usePeople();
  const detail = bill.data;

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link to="/cartoes" className="text-sm font-semibold text-ink-muted hover:text-ink">
          ← cartões
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {detail ? cardLabel(detail.card) : 'fatura'}
        </h1>
        <p className="text-ink-muted">fatura de {formatMonth(month)}</p>
      </div>

      <MonthStrip cardId={cardId} month={month} />

      {bill.isPending && (
        <Loading label="carregando a fatura">
          <SkeletonKpi />
          <SkeletonList rows={5} />
        </Loading>
      )}
      {bill.isError && (
        <ErrorState title="Não foi possível carregar esta fatura." onRetry={bill.refetch} />
      )}
      {detail && (
        <>
          <Summary detail={detail} />
          <div className="flex justify-between text-sm font-semibold">
            {detail.previousMonth ? (
              <Link to={`/cartoes/${cardId}/${detail.previousMonth}`} className="hover:underline">
                ← {formatMonth(detail.previousMonth)}
              </Link>
            ) : (
              <span />
            )}
            {detail.nextMonth && (
              <Link to={`/cartoes/${cardId}/${detail.nextMonth}`} className="hover:underline">
                {formatMonth(detail.nextMonth)} →
              </Link>
            )}
          </div>
          {detail.items.length === 0 ? (
            <EmptyState title={<>nada nesta fatura.</>} />
          ) : (
            <ul
              aria-label="lançamentos da fatura"
              className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface"
            >
              {detail.items.map((item) =>
                item.kind === 'EXPECTED' ? (
                  <ExpectedRow key={`${item.recurrenceId}-${item.date}`} item={item} />
                ) : (
                  <ItemRow
                    key={
                      item.kind === 'MOVEMENT'
                        ? item.movement.id
                        : `${item.purchaseKey}-${item.installment.number}`
                    }
                    item={item}
                    purchase={detail.purchases.find((p) => p.key === item.purchaseKey)}
                    categories={categories.data ?? []}
                    people={people.data ?? []}
                    month={month}
                  />
                ),
              )}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
