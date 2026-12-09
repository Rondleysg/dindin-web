import { useState } from 'react';
import { describeApiError } from '@shared/lib/describe-api-error';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import {
  AUTO,
  type ICategory,
  type IClassification,
} from '@features/classification/classification-api';
import {
  CHOOSABLE_CLASSIFICATIONS,
  LOAN_CLASSIFICATIONS,
  CLASSIFICATION_LABEL,
} from '@features/classification/classification-labels';
import { useAnnotateMovements } from '@features/classification/use-classification';

const KEEP = '';
const NONE = 'NONE';

/** A mesma classificação e/ou categoria para todos os selecionados. */
export function BulkBar({
  ids,
  categories,
  onDone,
}: {
  readonly ids: readonly string[];
  readonly categories: readonly ICategory[];
  readonly onDone: () => void;
}) {
  const [classification, setClassification] = useState(KEEP);
  const [category, setCategory] = useState(KEEP);
  const [error, setError] = useState<string | null>(null);
  const annotate = useAnnotateMovements();

  const apply = async (): Promise<void> => {
    setError(null);
    try {
      await annotate.mutateAsync({
        ids,
        input: {
          ...(classification
            ? { classification: classification as IClassification | typeof AUTO }
            : {}),
          ...(category ? { categoryId: category === NONE ? null : category } : {}),
        },
      });
      onDone();
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível aplicar. Tente de novo.'));
    }
  };

  return (
    <section
      aria-label="Classificar selecionados"
      className="sticky bottom-4 z-10 space-y-3 rounded-card bg-ink p-5 text-canvas shadow-xl"
    >
      <p className="font-semibold">
        {ids.length === 1 ? '1 selecionado' : `${ids.length} selecionados`}
      </p>
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-3 text-ink sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end [&_label]:text-canvas">
        <SelectField
          label="Classificação"
          value={classification}
          onChange={(event) => setClassification(event.target.value)}
          options={[
            { value: KEEP, label: 'manter' },
            { value: AUTO, label: 'automático' },
            // Empréstimo é um por vez, no editor: cada lançamento tem o seu.
            ...CHOOSABLE_CLASSIFICATIONS.filter(
              (value) => !LOAN_CLASSIFICATIONS.includes(value),
            ).map((value) => ({
              value,
              label: CLASSIFICATION_LABEL[value],
            })),
          ]}
        />
        <SelectField
          label="Categoria"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
          options={[
            { value: KEEP, label: 'manter' },
            { value: AUTO, label: 'automático' },
            { value: NONE, label: 'sem categoria' },
            ...categories.filter((c) => !c.archived).map((c) => ({ value: c.id, label: c.name })),
          ]}
        />
        <Button
          disabled={!classification && !category}
          loading={annotate.isPending}
          onClick={() => void apply()}
        >
          aplicar
        </Button>
        <Button variant="ghost" className="text-canvas hover:bg-canvas/10" onClick={onDone}>
          limpar seleção
        </Button>
      </div>
    </section>
  );
}
