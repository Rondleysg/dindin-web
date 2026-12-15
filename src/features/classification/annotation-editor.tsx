import { useId, useState, type FormEvent } from 'react';
import { describeApiError } from '@shared/lib/describe-api-error';
import { Alert } from '@shared/ui/alert';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { type IMovement } from '@features/movements/movements-api';
import { useDeleteMovement } from '@features/movements/use-movements';
import { usePeople } from '@features/people/use-people';
import { loanOptionLabel } from '@features/loans/loan-labels';
import { useLoans } from '@features/loans/use-loans';
import {
  AUTO,
  type IAnnotateInput,
  type ICategory,
  type IClassification,
  type IRuleField,
} from './classification-api';
import { choosableFor, CLASSIFICATION_LABEL } from './classification-labels';
import { suggestRulePattern } from './rule-pattern';
import { useAnnotateMovement } from './use-classification';
import { useMoneyFormat } from '@shared/ui/use-money-format';
import { AllocationsEditor } from './allocations-editor';
import { rowsOf, toAllocations } from './allocation-rows';

const NONE = 'NONE';

/**
 * Os valores iniciais do editor. O que está no automático começa em
 * "automático", e salvar não muda nada. O que pede revisão começa no valor
 * detectado, e salvar o confirma.
 */
function initialValues(movement: IMovement): { classification: string; category: string } {
  const { annotation } = movement;
  const confirmable = annotation.classificationSource === 'MANUAL' || annotation.needsReview;
  return {
    classification: !confirmable
      ? AUTO
      : annotation.classification === 'UNCLASSIFIED'
        ? ''
        : annotation.classification,
    category: annotation.categorySource === 'MANUAL' ? (annotation.categoryId ?? NONE) : AUTO,
  };
}

/** Categorias do tipo do lançamento primeiro (gasto numa saída, receita numa entrada). */
function categoryOptions(
  categories: readonly ICategory[],
  movement: IMovement,
): { value: string; label: string }[] {
  const preferred = movement.amountCents < 0 ? 'EXPENSE' : 'INCOME';
  const usable = categories.filter(
    (category) => !category.archived || category.id === movement.annotation.categoryId,
  );
  return [
    ...usable.filter((category) => category.kind === preferred),
    ...usable.filter((category) => category.kind !== preferred),
  ].map((category) => ({ value: category.id, label: category.name }));
}

export function AnnotationEditor({
  movement,
  categories,
  onClose,
}: {
  readonly movement: IMovement;
  readonly categories: readonly ICategory[];
  readonly onClose: () => void;
}) {
  const { maskMoney, formatCents } = useMoneyFormat();
  const ids = useId();
  const initial = initialValues(movement);
  const [classification, setClassification] = useState(initial.classification);
  const [category, setCategory] = useState(initial.category);
  const suggestion = suggestRulePattern(movement.description);
  const [ruleOn, setRuleOn] = useState(false);
  const [ruleField, setRuleField] = useState<IRuleField>(
    suggestion || !movement.counterpartyName ? 'DESCRIPTION' : 'COUNTERPARTY',
  );
  const [ruleText, setRuleText] = useState(suggestion || (movement.counterpartyName ?? ''));
  const [person, setPerson] = useState(
    movement.annotation.personSource === 'MANUAL' ? (movement.annotation.personId ?? AUTO) : AUTO,
  );
  const people = usePeople();
  // Confirmar uma parcela reconhecida confirma também o empréstimo dela.
  const [loan, setLoan] = useState(
    movement.annotation.loanSource === 'MANUAL' ||
      (movement.annotation.needsReview && movement.annotation.loanId)
      ? (movement.annotation.loanId ?? AUTO)
      : AUTO,
  );
  const [rows, setRows] = useState(() => rowsOf(movement.allocations));
  const [error, setError] = useState<string | null>(null);
  const annotate = useAnnotateMovement();
  const remove = useDeleteMovement();

  const { annotation } = movement;
  const autoCategory = categories.find((c) => c.id === annotation.categoryId);
  const autoClassificationLabel =
    annotation.classificationSource === 'MANUAL'
      ? 'automático'
      : `automático · ${CLASSIFICATION_LABEL[annotation.classification]}`;
  const autoCategoryLabel =
    annotation.categorySource === 'MANUAL' || !autoCategory
      ? 'automático'
      : `automático · ${autoCategory.name}`;

  // A pessoa só aparece num recebimento: o escolhido, ou o automático que já é recebimento.
  const effective = classification === AUTO ? annotation.classification : classification;
  const isRepayment = effective === 'PERSON_REPAYMENT';
  const personChosen = isRepayment && person !== AUTO;
  const autoPerson = people.data?.find((p) => p.id === annotation.personId);
  const personOptions = (people.data ?? []).filter((p) => !p.archived || p.id === person);

  // O empréstimo só aparece numa parcela ou no dinheiro emprestado.
  const isLoan = effective === 'LOAN_REPAYMENT' || effective === 'LOAN_DISBURSEMENT';
  const loanChosen = isLoan && loan !== AUTO;
  // Um Pix dividido escolhe empréstimos e pessoas em cada parte.
  const isCollection = effective === 'COLLECTION';
  const loans = useLoans(undefined, { enabled: isLoan || isCollection });
  const autoLoan = loans.data?.find((l) => l.id === annotation.loanId);
  // Quitado ou dado como perdido não recebe mais; o já ligado continua na lista.
  const loanOptions = (loans.data ?? []).filter(
    (l) =>
      (l.status === 'ACTIVE' && l.progress.situation !== 'PAID_OFF') ||
      l.id === loan ||
      l.id === annotation.loanId,
  );

  const onSubmit = async (event: FormEvent): Promise<void> => {
    event.preventDefault();
    setError(null);
    if (isCollection) {
      const result = toAllocations(rows, movement.amountCents, formatCents);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      try {
        await annotate.mutateAsync({
          id: movement.id,
          input: {
            allocations: result.allocations,
            categoryId: category === NONE ? null : category,
          },
        });
        onClose();
      } catch (caught) {
        setError(describeApiError(caught, 'Não foi possível salvar. Tente de novo.'));
      }
      return;
    }
    const input: IAnnotateInput = {
      ...(personChosen
        ? { classification: 'PERSON_REPAYMENT', personId: person }
        : loanChosen
          ? { classification: effective, loanId: loan }
          : classification
            ? { classification: classification as IClassification | typeof AUTO }
            : {}),
      categoryId: category === NONE ? null : category,
      // Voltar a pessoa ou o empréstimo ao automático desfaz a escolha manual.
      ...(!personChosen && annotation.personSource === 'MANUAL' ? { personId: AUTO } : {}),
      ...(!loanChosen && annotation.loanSource === 'MANUAL' ? { loanId: AUTO } : {}),
      ...(ruleOn ? { rule: { field: ruleField, contains: ruleText } } : {}),
    };
    if (
      ruleOn &&
      !personChosen &&
      !loanChosen &&
      (!classification || classification === AUTO) &&
      category === AUTO
    ) {
      setError('Para criar a regra, escolha a classificação ou a categoria.');
      return;
    }
    try {
      await annotate.mutateAsync({ id: movement.id, input });
      onClose();
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível salvar. Tente de novo.'));
    }
  };

  const onDelete = async (): Promise<void> => {
    setError(null);
    try {
      await remove.mutateAsync(movement.id);
    } catch (caught) {
      setError(describeApiError(caught, 'Não foi possível apagar. Tente de novo.'));
    }
  };

  return (
    <form
      aria-label={`Classificar ${movement.description}`}
      onSubmit={(event) => void onSubmit(event)}
      className="space-y-4 border-t border-line bg-raised/60 px-5 py-4"
    >
      {error && <Alert>{error}</Alert>}
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Classificação"
          value={classification}
          onChange={(event) => setClassification(event.target.value)}
          options={[
            ...(initial.classification === '' ? [{ value: '', label: 'escolha…' }] : []),
            { value: AUTO, label: autoClassificationLabel },
            ...choosableFor(movement.amountCents).map((value) => ({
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
            { value: AUTO, label: autoCategoryLabel },
            { value: NONE, label: 'sem categoria' },
            ...categoryOptions(categories, movement),
          ]}
        />
      </div>
      {isRepayment && (
        <SelectField
          label="Quem pagou"
          value={person}
          onChange={(event) => setPerson(event.target.value)}
          options={[
            {
              value: AUTO,
              label:
                annotation.personSource !== 'MANUAL' && autoPerson
                  ? `automático · ${autoPerson.name}`
                  : 'automático',
            },
            ...personOptions.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
      )}

      {isCollection && (
        <AllocationsEditor
          totalCents={movement.amountCents}
          rows={rows}
          onChange={setRows}
          loans={loans.data ?? []}
          people={people.data ?? []}
        />
      )}

      {isLoan && (
        <SelectField
          label="Qual empréstimo"
          value={loan}
          onChange={(event) => setLoan(event.target.value)}
          options={[
            {
              value: AUTO,
              label:
                annotation.loanSource !== 'MANUAL' && autoLoan
                  ? `automático · ${maskMoney(loanOptionLabel(autoLoan))}`
                  : 'automático',
            },
            ...loanOptions.map((l) => ({ value: l.id, label: maskMoney(loanOptionLabel(l)) })),
          ]}
        />
      )}

      {/* Cada Pix se divide de um jeito: não vira regra. */}
      {!isCollection && (
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="size-4 accent-ink"
              checked={ruleOn}
              onChange={(event) => setRuleOn(event.target.checked)}
            />
            {movement.amountCents < 0 ? 'sempre que uma saída' : 'sempre que uma entrada'} tiver o
            mesmo trecho, fazer igual
          </label>
          {ruleOn && (
            <div className="grid gap-4 sm:grid-cols-[12rem_1fr]">
              <SelectField
                id={`${ids}-campo`}
                label="Onde procurar"
                value={ruleField}
                onChange={(event) => setRuleField(event.target.value as IRuleField)}
                options={[
                  { value: 'DESCRIPTION', label: 'descrição' },
                  ...(movement.counterpartyName
                    ? [{ value: 'COUNTERPARTY', label: 'quem pagou ou recebeu' }]
                    : []),
                ]}
              />
              <TextField
                label="Contém"
                value={ruleText}
                onChange={(event) => setRuleText(event.target.value)}
              />
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="dark" className="h-10" loading={annotate.isPending}>
          salvar
        </Button>
        <Button variant="ghost" className="h-10" onClick={onClose}>
          cancelar
        </Button>
        {movement.isManual && (
          <Button
            variant="ghost"
            className="ml-auto h-10 text-negative"
            loading={remove.isPending}
            onClick={() => void onDelete()}
          >
            apagar lançamento
          </Button>
        )}
      </div>
    </form>
  );
}
