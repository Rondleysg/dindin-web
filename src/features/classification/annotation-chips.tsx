import { Badge } from '@shared/ui/badge';
import { type IAnnotation, type ICategory } from './classification-api';
import { CLASSIFICATION_LABEL } from './classification-labels';

/** A classificação e a categoria de um lançamento, em selos. */
export function AnnotationChips({
  annotation,
  category,
}: {
  readonly annotation: IAnnotation;
  readonly category: ICategory | undefined;
}) {
  const unclassified = annotation.classification === 'UNCLASSIFIED';
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      <Badge tone={unclassified ? 'brand' : 'neutral'}>
        {CLASSIFICATION_LABEL[annotation.classification]}
      </Badge>
      {annotation.needsReview && !unclassified && <Badge tone="brand">a revisar</Badge>}
      {annotation.recurrenceId && (
        <Badge>
          {annotation.classification === 'INCOME' ? 'receita recorrente' : 'assinatura'}
        </Badge>
      )}
      {category ? (
        <Badge>
          <span
            aria-hidden="true"
            className="mr-1.5 inline-block size-2 rounded-full"
            style={{ backgroundColor: category.color }}
          />
          {category.name}
        </Badge>
      ) : (
        <span className="text-xs text-ink-muted underline decoration-dotted underline-offset-4">
          sem categoria
        </span>
      )}
    </span>
  );
}
