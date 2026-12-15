import { useState } from 'react';
import { clsx } from 'clsx';
import { formatShortDate, formatShortMonth, plural, toCivilDate } from '@shared/lib/format';
import { Donut, type IMonthBar, MonthBars } from '@shared/ui/charts';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { Panel } from '@shared/ui/panel';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { BILL_STATE_LABEL, CHARGE_LABEL, billStatus } from './bill-labels';
import { BILL_PART_LABEL, type IBillPart, billComposition } from './bill-composition';
import { type IBillDetail, type IBillSummary } from './cards-api';
import { billConclusion, compositionConclusion } from './conclusions';
import { useBills } from './use-cards';

const CURRENT_YEAR = toCivilDate().slice(0, 4);

/** As cores das fatias, na ordem fixa do kit; os encargos são custo a mais. */
const PART_COLOR: Record<IBillPart, string> = {
  ONE_OFF: 'var(--color-series-1)',
  NEW_INSTALLMENT: 'var(--color-series-2)',
  OLD_INSTALLMENT: 'var(--color-series-3)',
  EXPECTED: 'var(--color-series-4)',
  CHARGES: 'var(--color-bad)',
};

function barKind(bill: IBillSummary): IMonthBar['kind'] {
  if (bill.state === 'OPEN') return 'current';
  return bill.state === 'FUTURE' ? 'future' : 'past';
}

/** As faturas do cartão em barras, da mais velha para a mais nova. */
export function BillMonths({ cardId, month }: { readonly cardId: string; readonly month: string }) {
  const bills = useBills(cardId);
  const { formatCents, maskMoney } = useMoneyFormat();
  if (!bills.isSuccess) return null;
  const months: IMonthBar[] = [...bills.data.bills].reverse().map((bill) => ({
    key: bill.month,
    label: formatShortMonth(bill.month, CURRENT_YEAR),
    cents: Math.max(0, bill.totalCents),
    kind: barKind(bill),
    state:
      bill.state === 'CLOSED' ? maskMoney(billStatus(bill).label) : BILL_STATE_LABEL[bill.state],
    href: `/cartoes/${cardId}/${bill.month}`,
  }));
  return <MonthBars months={months} selected={month} format={formatCents} label="faturas" />;
}

const HERO_LABEL: Record<IBillSummary['state'], string> = {
  CLOSED: 'fatura fechada',
  OPEN: 'fatura aberta',
  FUTURE: 'fatura futura',
};

const SOURCE_NOTE: Record<IBillSummary['state'], string> = {
  CLOSED: 'já fechou, mas o banco ainda não mandou: o total é a soma dos lançamentos.',
  OPEN: 'em andamento: a soma do que entrou até agora, mais as parcelas que vão cair nela.',
  FUTURE: 'o que já está lançado ou projetado para esta fatura.',
};

/** O destaque: o total da fatura, o que diz o estado dela e, se pagou em parte, quanto. */
export function BillHero({
  bill,
  className,
}: {
  readonly bill: IBillSummary;
  readonly className?: string;
}) {
  const { formatCents } = useMoneyFormat();
  const paid = bill.paidCents ?? 0;
  const showPaid = bill.state === 'CLOSED' && bill.payment !== 'PAID' && bill.totalCents > 0;
  const counts = [
    bill.movementCount > 0 && plural(bill.movementCount, 'lançamento', 'lançamentos'),
    bill.projectedCount > 0 &&
      plural(bill.projectedCount, 'parcela prevista', 'parcelas previstas'),
    bill.expectedCount > 0 &&
      plural(bill.expectedCount, 'assinatura prevista', 'assinaturas previstas'),
  ].filter(Boolean);
  return (
    <Panel
      title={HERO_LABEL[bill.state]}
      label="resumo da fatura"
      conclusion={billConclusion(bill, formatCents, toCivilDate())}
      tone="brand"
      className={className}
    >
      <Money cents={bill.totalCents} size="hero" animate className="block whitespace-nowrap" />
      <p className="text-sm font-medium">
        fecha {formatShortDate(bill.closeDate)} · vence {formatShortDate(bill.dueDate)}
        {bill.minimumCents !== null && (
          <span className="whitespace-nowrap"> · mínimo {formatCents(bill.minimumCents)}</span>
        )}
      </p>
      {showPaid && (
        <div className="space-y-1.5">
          <Meter
            value={paid}
            max={bill.totalCents}
            label="pago da fatura"
            tone="neutral"
            className="bg-on-brand/15"
          />
          <p className="text-xs font-medium">
            pago <Money cents={paid} /> de <Money cents={bill.totalCents} />
          </p>
        </div>
      )}
      <p className="mt-auto text-sm font-medium">{counts.join(' · ')}</p>
      <p className="text-sm opacity-75">
        {bill.source === 'BANK' ? 'fechada pelo banco: o total é o dele.' : SOURCE_NOTE[bill.state]}
      </p>
    </Panel>
  );
}

/** Do que é feita a fatura: a rosca com as fatias e a legenda ao lado. */
export function CompositionCard({
  detail,
  className,
}: {
  readonly detail: IBillDetail;
  readonly className?: string;
}) {
  const [active, setActive] = useState<string | null>(null);
  const composition = billComposition(detail);
  const { parts, spentCents } = composition;
  const shown = parts.find((part) => part.key === active) ?? parts[0];
  const share = (cents: number): string =>
    spentCents > 0 ? `${Math.round((cents / spentCents) * 100)}%` : '0%';
  const charges = detail.bill.charges;

  return (
    <Panel
      title="do que é feita"
      conclusion={compositionConclusion(composition) ?? undefined}
      className={className}
    >
      {parts.length === 0 ? (
        <p className="text-sm text-ink-muted">nenhum gasto nesta fatura ainda.</p>
      ) : (
        <div className="flex flex-1 flex-col items-center gap-5 sm:flex-row">
          <Donut
            slices={parts.map((part) => ({
              key: part.key,
              value: part.cents,
              color: PART_COLOR[part.key],
            }))}
            label="do que é feita a fatura"
            size={148}
            active={active}
            onActive={setActive}
          >
            {shown && (
              <>
                <span className="max-w-24 truncate text-xs text-ink-muted">
                  {BILL_PART_LABEL[shown.key]}
                </span>
                <span className="text-lg font-extrabold tabular-nums">{share(shown.cents)}</span>
              </>
            )}
          </Donut>
          <div className="w-full min-w-0 space-y-3">
            <ul aria-label="partes da fatura" className="space-y-1">
              {parts.map((part) => (
                <li
                  key={part.key}
                  tabIndex={0}
                  onPointerEnter={() => setActive(part.key)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(part.key)}
                  onBlur={() => setActive(null)}
                  className={clsx(
                    'flex items-center justify-between gap-3 rounded-field px-2 py-1.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-focus',
                    active === part.key && 'bg-raised',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: PART_COLOR[part.key] }}
                    />
                    <span className="truncate">{BILL_PART_LABEL[part.key]}</span>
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
            {(composition.creditsCents > 0 ||
              composition.peopleCents > 0 ||
              charges.length > 0) && (
              <ul className="space-y-0.5 border-t border-line px-2 pt-3 text-xs text-ink-muted">
                {composition.peopleCents > 0 && (
                  <li>
                    <Money cents={composition.peopleCents} /> disso é das pessoas
                  </li>
                )}
                {composition.creditsCents > 0 && (
                  <li>
                    − <Money cents={composition.creditsCents} /> de estornos e créditos
                  </li>
                )}
                {charges.length > 0 && (
                  <li aria-label="encargos">
                    {charges.map((charge, index) => (
                      <span key={charge.type}>
                        {index > 0 && ' · '}
                        {CHARGE_LABEL[charge.type] ?? charge.type}{' '}
                        <Money cents={charge.amountCents} />
                      </span>
                    ))}
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      )}
    </Panel>
  );
}
