import { Badge } from '@shared/ui/badge';
import { type IAnnotation } from '@features/classification/classification-api';
import { type IPerson, type ISplit } from './people-api';

function names(ids: readonly string[], people: readonly IPerson[]): string {
  const list = ids.map((id) => people.find((p) => p.id === id)?.name ?? 'alguém');
  return list.length <= 1 ? (list[0] ?? '') : `${list.slice(0, -1).join(', ')} e ${list.at(-1)}`;
}

/** De quem é o recebimento e com quem o gasto foi rateado. */
export function PeopleBadges({
  annotation,
  split,
  people,
}: {
  readonly annotation?: IAnnotation;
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
      {sharedWith.length > 0 && <Badge>rateado com {names(sharedWith, people)}</Badge>}
    </>
  );
}
