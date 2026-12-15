import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { clsx } from 'clsx';
import { formatMonth, formatShortDate, toCivilDate } from '@shared/lib/format';
import { AnnotationChips } from '@features/classification/annotation-chips';
import { type ICategory } from '@features/classification/classification-api';
import { NEUTRAL_CLASSIFICATIONS } from '@features/classification/classification-labels';
import { useCategories } from '@features/classification/use-classification';
import { type IBillItem, type IPurchase, cardLabel } from './cards-api';
import { BillHero, BillMonths, CompositionCard } from './bill-overview';
import { PeopleBadges } from '@features/people/people-badges';
import { isSplittable } from '@features/people/people-labels';
import { type IPerson } from '@features/people/people-api';
import { SplitEditor } from '@features/people/split-editor';
import { usePeople } from '@features/people/use-people';
import { PurchaseTimeline } from './purchase-timeline';
import { useBill } from './use-cards';
import { cardColorOf } from './card-color';
import { Money } from '@shared/ui/money';
import { LabelEditor } from '@features/movements/label-editor';
import { StatusBadge } from '@shared/ui/status-badge';
import { EmptyState, ErrorState, Loading, SkeletonKpi, SkeletonList } from '@shared/ui/states';

const CURRENT_YEAR = toCivilDate().slice(0, 4);

/** Uma assinatura que ainda vai cobrar nesta fatura. Some quando a cobrança chega. */
function ExpectedRow({ item }: { readonly item: Extract<IBillItem, { kind: 'EXPECTED' }> }) {
  return (
    <li className="bg-raised/40 px-5 py-4">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex items-center gap-2 font-semibold">
            <span className="truncate">{item.description}</span>
            <StatusBadge status="projected">assinatura prevista</StatusBadge>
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
  const [naming, setNaming] = useState(false);
  const projected = item.kind === 'PROJECTED';
  const bankName = projected ? item.description : item.movement.description;
  const label = (projected ? item.label : item.movement.label) ?? null;
  const description = label ?? bankName;
  const amountCents = projected ? item.amountCents : item.movement.amountCents;
  const installment = projected ? item.installment : item.movement.installment;
  const neutral =
    !projected && NEUTRAL_CLASSIFICATIONS.has(item.movement.annotation.classification);
  // Estorno e crédito são bons para mim; pagamento da fatura e transferência, não.
  const credit = !projected && !neutral && amountCents > 0;
  return (
    <li className={clsx('px-5 py-4', projected && 'bg-raised/40')}>
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex items-center gap-2 font-semibold">
            <span className="truncate">{description}</span>
            {projected && <StatusBadge status="projected">projetada</StatusBadge>}
            {!projected && item.movement.status === 'PENDING' && (
              <StatusBadge status="attention">pendente</StatusBadge>
            )}
          </p>
          <p className="text-sm text-ink-muted">
            {label && `${bankName} · `}
            {!projected && formatShortDate(item.movement.date)}
            {!projected && item.movement.time && ` às ${item.movement.time}`}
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
              <button
                type="button"
                aria-expanded={naming}
                aria-label={`Apelido de ${item.movement.description}`}
                onClick={() => setNaming(!naming)}
                className="rounded-full px-2 py-0.5 text-xs font-semibold text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink"
              >
                {label ? 'mudar apelido' : 'dar apelido'}
              </button>
            </div>
          )}
          {projected && purchase?.split && <PeopleBadges split={purchase.split} people={people} />}
        </div>
        <p
          className={clsx(
            'shrink-0 font-bold whitespace-nowrap tabular-nums',
            (projected || neutral) && 'text-ink-muted',
          )}
        >
          <Money cents={amountCents} signed meaning={credit ? 'good' : undefined} />
        </p>
      </div>
      {open && purchase && (
        <div className="mt-3">
          <PurchaseTimeline purchase={purchase} currentMonth={month} currentYear={CURRENT_YEAR} />
        </div>
      )}
      {naming && !projected && (
        <div className="-mx-5 mt-3">
          <LabelEditor
            movementId={item.movement.id}
            bankName={item.movement.description}
            current={label}
            installments={item.movement.purchase?.totalInstallments ?? null}
            onClose={() => setNaming(false)}
          />
        </div>
      )}
      {splitting && !projected && (
        <SplitEditor
          target={{
            movementId: item.movement.id,
            description,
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
  const bankColor = detail ? (cardColorOf(detail.card)?.color ?? null) : null;

  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <Link to="/cartoes" className="text-sm font-semibold text-ink-muted hover:text-ink">
          ← cartões
        </Link>
        <h1 className="text-3xl font-extrabold tracking-tight">
          {detail ? cardLabel(detail.card) : 'fatura'}
        </h1>
        {bankColor && (
          <span
            aria-hidden
            data-bank-color={bankColor}
            className="mt-2 block h-1.5 w-16 rounded-full"
            style={{ backgroundColor: bankColor }}
          />
        )}
        <p className="text-ink-muted">fatura de {formatMonth(month)}</p>
      </div>

      <BillMonths cardId={cardId} month={month} />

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
          <div className="grid gap-4 lg:grid-cols-5">
            <BillHero bill={detail.bill} className="rounded-[2rem] lg:col-span-2" />
            <CompositionCard detail={detail} className="lg:col-span-3" />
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
