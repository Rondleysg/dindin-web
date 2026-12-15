import { Badge } from '@shared/ui/badge';
import { type IAllocation, type IAnnotation } from '@features/classification/classification-api';
import { plural } from '@shared/lib/format';
import { type IPerson, type ISplit } from './people-api';

function names(ids: readonly string[], people: readonly IPerson[]): string {
  const list = ids.map((id) => people.find((p) => p.id === id)?.name ?? 'alguém');
  return list.length <= 1 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} e ${list.at(-1)}`;
}

/** "Ana e 2 empréstimos": para onde foram as partes de um Pix dividido. */
function partsLabel(allocations: readonly IAllocation[], people: readonly IPerson[]): string {
  const personIds = [
    ...new Set(allocations.flatMap((a) => (a.kind === 'PERSON' ? [a.personId] : []))),
  ];
  const loans = allocations.filter((a) => a.kind === 'LOAN').length;
  const parts = [
    ...(personIds.length > 0 ? [names(personIds, people)] : []),
    ...(loans > 0 ? [plural(loans, 'empréstimo', 'empréstimos')] : []),
  ];
  return parts.join(' e ');
}

/** De quem é o recebimento, para onde foi o Pix dividido e com quem o gasto foi rateado. */
export function PeopleBadges({
  annotation,
  allocations,
  split,
  people,
}: {
  readonly annotation?: IAnnotation;
  readonly allocations?: readonly IAllocation[] | null;
  readonly split: ISplit | null;
  readonly people: readonly IPerson[];
}) {
  const sharedWith = (split?.shares ?? [])
    .filter((share) => share.personId !== null && share.amountCents > 0)
    .map((share) => share.personId!);
  return (
    <>
      {annotation?.classification === 'PERSON_REPAYMENT' && annotation.personId && (
        <Badge tone="positive">de {names([annotation.personId], people)}</Badge>
      )}
      {annotation?.classification === 'COLLECTION' && allocations && allocations.length > 0 && (
        <Badge tone="positive">para {partsLabel(allocations, people)}</Badge>
      )}
      {sharedWith.length > 0 && <Badge>rateado com {names(sharedWith, people)}</Badge>}
    </>
  );
}
