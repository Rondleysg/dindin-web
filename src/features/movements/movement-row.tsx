import { clsx } from 'clsx';
import { formatSignedCents } from '@shared/lib/format';
import { Badge } from '@shared/ui/badge';
import { accountLabel, type IAccountListItem } from '@features/accounts/accounts-api';
import { AnnotationChips } from '@features/classification/annotation-chips';
import { AnnotationEditor } from '@features/classification/annotation-editor';
import { type ICategory } from '@features/classification/classification-api';
import { NEUTRAL_CLASSIFICATIONS } from '@features/classification/classification-labels';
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
          <button
            type="button"
            aria-expanded={editing}
            aria-label={`Classificar ${movement.description}`}
            onClick={onToggleEditing}
            className="mt-2 -ml-1 rounded-full p-1 transition-colors hover:bg-raised focus-visible:outline-2 focus-visible:outline-focus"
          >
            <AnnotationChips
              annotation={movement.annotation}
              category={categories.find((c) => c.id === movement.annotation.categoryId)}
            />
          </button>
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
    </li>
  );
}
