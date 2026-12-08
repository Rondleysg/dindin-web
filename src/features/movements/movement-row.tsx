import { useState } from 'react';
import { clsx } from 'clsx';
import { formatSignedCents } from '@shared/lib/format';
import { Badge } from '@shared/ui/badge';
import { accountLabel, type IAccountListItem } from '@features/accounts/accounts-api';
import { AnnotationChips } from '@features/classification/annotation-chips';
import { AnnotationEditor } from '@features/classification/annotation-editor';
import { type ICategory } from '@features/classification/classification-api';
import { NEUTRAL_CLASSIFICATIONS } from '@features/classification/classification-labels';
import { PeopleBadges } from '@features/people/people-badges';
import { isSplittable } from '@features/people/people-labels';
import { SplitEditor } from '@features/people/split-editor';
import { usePeople } from '@features/people/use-people';
import { type IMovement, type IMovementMethod } from './movements-api';

const METHOD_LABEL: Record<IMovementMethod, string | null> = {
  PIX: 'pix',
  TED: 'ted',
  DOC: 'doc',
  TRANSFER: 'transferência',
  BOLETO: 'boleto',
  CARD: 'cartão',
  BILL_PAYMENT: 'pagamento de fatura',
  FEE: 'tarifa',
  WITHDRAWAL: 'saque',
  DEPOSIT: 'depósito',
  REFUND: 'estorno',
  OTHER: null,
};

export interface IMovementRowProps {
  readonly movement: IMovement;
  readonly account: IAccountListItem | undefined;
  readonly categories: readonly ICategory[];
  readonly today: string;
  readonly selected: boolean;
  readonly onToggleSelected: () => void;
  readonly editing: boolean;
  readonly onToggleEditing: () => void;
}

export function MovementRow({
  movement,
  account,
  categories,
  today,
  selected,
  onToggleSelected,
  editing,
  onToggleEditing,
}: IMovementRowProps) {
  const [splitting, setSplitting] = useState(false);
  const people = usePeople();
  // Parcelas que o banco já lançou para os próximos meses: ainda não aconteceram.
  const isFuture = movement.date > today;
  const isNeutral = NEUTRAL_CLASSIFICATIONS.has(movement.annotation.classification);
  const details = [
    account && accountLabel(account),
    METHOD_LABEL[movement.method],
    movement.installment && `parcela ${movement.installment.number}/${movement.installment.total}`,
    movement.counterpartyName,
  ].filter(Boolean);

  return (
    <li className={clsx(selected && 'bg-brand/10')}>
      <div className="flex items-start gap-3 px-5 py-4">
        <input
          type="checkbox"
          className="mt-1.5 size-4 shrink-0 accent-ink"
          aria-label={`Selecionar ${movement.description}`}
          checked={selected}
          onChange={onToggleSelected}
        />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-semibold">
            <span className="truncate">{movement.description}</span>
            {isFuture && <Badge>futuro</Badge>}
            {!isFuture && movement.status === 'PENDING' && <Badge tone="brand">pendente</Badge>}
            {movement.isManual && <Badge>manual</Badge>}
          </p>
          <p className="truncate text-sm text-ink-muted">{details.join(' · ')}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-expanded={editing}
              aria-label={`Classificar ${movement.description}`}
              onClick={onToggleEditing}
              className="-ml-1 rounded-full p-1 transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus"
            >
              <AnnotationChips
                annotation={movement.annotation}
                category={categories.find((c) => c.id === movement.annotation.categoryId)}
              />
            </button>
            <PeopleBadges
              annotation={movement.annotation}
              split={movement.split}
              people={people.data ?? []}
            />
            {isSplittable(movement.annotation) && (
              <button
                type="button"
                aria-expanded={splitting}
                aria-label={`Ratear ${movement.description}`}
                onClick={() => setSplitting(!splitting)}
                className="rounded-full px-2 py-0.5 text-xs font-semibold text-ink-muted underline decoration-dotted underline-offset-4 hover:text-ink"
              >
                ratear
              </button>
            )}
          </div>
        </div>
        <p
          className={clsx(
            'shrink-0 font-bold whitespace-nowrap tabular-nums',
            isNeutral ? 'text-ink-muted' : movement.amountCents > 0 ? 'text-positive' : 'text-ink',
          )}
        >
          {formatSignedCents(movement.amountCents, account?.currencyCode)}
        </p>
      </div>
      {editing && (
        <AnnotationEditor movement={movement} categories={categories} onClose={onToggleEditing} />
      )}
      {splitting && (
        <SplitEditor
          target={{
            movementId: movement.id,
            description: movement.description,
            totalCents: Math.abs(movement.purchase?.estimatedTotalCents ?? movement.amountCents),
            installments: movement.purchase?.totalInstallments ?? null,
            current: movement.split,
          }}
          onClose={() => setSplitting(false)}
        />
      )}
    </li>
  );
}
