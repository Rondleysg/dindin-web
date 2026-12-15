import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { clsx } from 'clsx';
import { motion, useReducedMotion } from 'motion/react';
import { useMonthSummary } from '@features/dashboard/use-dashboard';
import { toCivilDate } from '@shared/lib/format';
import { ArrowInIcon, ArrowOutIcon } from '@shared/ui/icons';
import { Meter } from '@shared/ui/meter';
import { Money } from '@shared/ui/money';
import { FIRST_LOAD } from '@shared/ui/motion/presets';
import { Panel } from '@shared/ui/panel';
import {
  categoryWeights,
  formatShare,
  type ICategoryWeight,
  weightsConclusion,
} from './category-weights';
import { describeApiError } from '@shared/lib/describe-api-error';
import { Alert } from '@shared/ui/alert';
import { Badge } from '@shared/ui/badge';
import { Button } from '@shared/ui/button';
import { SelectField } from '@shared/ui/select-field';
import { TextField } from '@shared/ui/text-field';
import { type ICategory, type IRule } from './classification-api';
import { CLASSIFICATION_LABEL } from './classification-labels';
import { type IPerson } from '@features/people/people-api';
import { usePeople } from '@features/people/use-people';
import {
  useCategories,
  useCreateCategory,
  useDeleteRule,
  useRules,
  useUpdateCategory,
} from './use-classification';
import { EmptyState, ErrorState, Loading, SkeletonList } from '@shared/ui/states';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Dê um nome').max(40, 'Até 40 letras'),
  kind: z.enum(['EXPENSE', 'INCOME']),
});
type ICategoryForm = z.infer<typeof categorySchema>;

function NewCategoryForm() {
  const create = useCreateCategory();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ICategoryForm>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: '', kind: 'EXPENSE' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setSubmitError(null);
    try {
      await create.mutateAsync(values);
      reset();
    } catch (error) {
      setSubmitError(describeApiError(error, 'Não foi possível criar. Tente de novo.'));
    }
  });

  return (
    <form
      noValidate
      aria-label="Nova categoria"
      onSubmit={(event) => void onSubmit(event)}
      className="space-y-3"
    >
      {submitError && <Alert>{submitError}</Alert>}
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-start">
        <TextField label="Nome" error={errors.name?.message} {...register('name')} />
        <SelectField
          label="Tipo"
          options={[
            { value: 'EXPENSE', label: 'gasto' },
            { value: 'INCOME', label: 'receita' },
          ]}
          {...register('kind')}
        />
        <Button type="submit" variant="dark" className="sm:mt-7" loading={create.isPending}>
          criar
        </Button>
      </div>
    </form>
  );
}

/** Uma categoria: a cor, o nome e, nos gastos, a barra da parte dela no mês. */
function CategoryRow({
  category,
  weight,
}: {
  readonly category: ICategory | null;
  readonly weight?: ICategoryWeight;
}) {
  const update = useUpdateCategory();
  const name = category?.name ?? 'sem categoria';
  return (
    <li className="space-y-2 px-5 py-3">
      <div className="flex items-center justify-between gap-3">
        <span
          className={clsx(
            'flex min-w-0 items-center gap-2',
            (!category || category.archived) && 'text-ink-muted',
          )}
        >
          <span
            aria-hidden="true"
            className={clsx(
              'inline-block size-3 shrink-0 rounded-full',
              !category && 'border-2 border-dashed border-ink-muted',
            )}
            style={category ? { backgroundColor: category.color } : undefined}
          />
          <span className="truncate font-semibold">{name}</span>
          {category?.archived && <Badge>arquivada</Badge>}
        </span>
        {category && (
          <Button
            variant="ghost"
            className="h-9 shrink-0 px-4"
            loading={update.isPending}
            aria-label={`${category.archived ? 'desarquivar' : 'arquivar'} ${category.name}`}
            onClick={() =>
              update.mutate({ id: category.id, input: { archived: !category.archived } })
            }
          >
            {category.archived ? 'desarquivar' : 'arquivar'}
          </Button>
        )}
      </div>
      {weight && weight.cents > 0 && (
        <div className="flex items-center gap-3">
          <Meter
            size="sm"
            tone="neutral"
            value={weight.share}
            max={1}
            color={category?.color}
            label={`parte de ${name} no gasto do mês`}
            className="flex-1"
          />
          <span className="shrink-0 text-sm whitespace-nowrap text-ink-muted tabular-nums">
            {formatShare(weight.share)} ·{' '}
            <Money cents={weight.cents} className="font-semibold text-ink" />
          </span>
        </div>
      )}
    </li>
  );
}

const LIST_CLASS =
  'divide-y divide-line overflow-hidden rounded-field border border-line bg-surface';

/** Um tipo de categoria: as ativas (com a barra, nos gastos) e as arquivadas recolhidas. */
function KindPanel({
  kind,
  categories,
  summary,
}: {
  readonly kind: 'EXPENSE' | 'INCOME';
  readonly categories: readonly ICategory[];
  readonly summary: ReturnType<typeof useMonthSummary>;
}) {
  const [showArchived, setShowArchived] = useState(false);
  const active = categories.filter((category) => !category.archived);
  const archived = categories.filter((category) => category.archived);
  const expense = kind === 'EXPENSE';
  const weights = expense ? categoryWeights(active, summary.data?.categories) : null;
  const conclusion = !expense
    ? undefined
    : summary.isError
      ? 'não deu para ver o peso de cada uma agora'
      : summary.data
        ? weightsConclusion(weights!)
        : undefined;
  return (
    <Panel
      title={expense ? 'gastos' : 'receitas'}
      conclusion={conclusion}
      axis={expense ? 'a parte de cada uma no gasto deste mês' : undefined}
    >
      {(weights ? weights.rows.length : active.length) > 0 && (
        <ul className={LIST_CLASS}>
          {weights
            ? weights.rows.map((row) => (
                <CategoryRow
                  key={row.category?.id ?? 'none'}
                  category={row.category}
                  weight={row}
                />
              ))
            : active.map((category) => <CategoryRow key={category.id} category={category} />)}
        </ul>
      )}
      {archived.length > 0 && (
        <>
          {showArchived && (
            <ul aria-label="arquivadas" className={LIST_CLASS}>
              {archived.map((category) => (
                <CategoryRow key={category.id} category={category} />
              ))}
            </ul>
          )}
          <button
            type="button"
            aria-expanded={showArchived}
            onClick={() => setShowArchived(!showArchived)}
            className="self-start px-1 text-sm font-semibold text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            {showArchived
              ? 'esconder as arquivadas'
              : archived.length === 1
                ? 'ver a arquivada'
                : `ver as ${archived.length} arquivadas`}
          </button>
        </>
      )}
    </Panel>
  );
}

function describeRule(
  rule: IRule,
  categories: readonly ICategory[],
  people: readonly IPerson[],
): string {
  const where = rule.field === 'DESCRIPTION' ? 'a descrição' : 'quem pagou ou recebeu';
  const direction = rule.direction === 'OUT' ? 'saída' : 'entrada';
  const effects = [
    rule.personId
      ? `recebimento de ${people.find((p) => p.id === rule.personId)?.name ?? 'alguém'}`
      : rule.classification && CLASSIFICATION_LABEL[rule.classification],
    rule.categoryId &&
      (categories.find((c) => c.id === rule.categoryId)?.name ?? 'categoria apagada'),
  ].filter(Boolean);
  return `${direction} em que ${where} contém “${rule.contains}” → ${effects.join(' · ')}`;
}

/** Uma regra, com a direção em ícone. Apagar pede confirmação. */
function RuleRow({ rule, text }: { readonly rule: IRule; readonly text: string }) {
  const remove = useDeleteRule();
  const [confirming, setConfirming] = useState(false);
  const Icon = rule.direction === 'OUT' ? ArrowOutIcon : ArrowInIcon;
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
      <span className="flex min-w-0 items-center gap-3">
        <span
          aria-hidden
          data-direction={rule.direction === 'OUT' ? 'out' : 'in'}
          className={clsx(
            'grid size-8 shrink-0 place-items-center rounded-full bg-raised',
            rule.direction === 'OUT' ? 'text-ink' : 'text-good',
          )}
        >
          <Icon className="size-4" strokeWidth={2.2} />
        </span>
        <span className="text-sm">{text}</span>
      </span>
      {confirming ? (
        <span className="flex shrink-0 gap-2">
          <Button
            variant="dark"
            className="h-9 px-4"
            loading={remove.isPending}
            onClick={() => remove.mutate(rule.id)}
          >
            apagar de vez
          </Button>
          <Button variant="ghost" className="h-9 px-4" onClick={() => setConfirming(false)}>
            manter
          </Button>
        </span>
      ) : (
        <Button
          variant="ghost"
          className="h-9 shrink-0 px-4 text-bad"
          aria-label={`apagar a regra “${rule.contains}”`}
          onClick={() => setConfirming(true)}
        >
          apagar
        </Button>
      )}
    </li>
  );
}

function RulesSection({ categories }: { readonly categories: readonly ICategory[] }) {
  const rules = useRules();
  const people = usePeople();
  return (
    <section aria-labelledby="titulo-regras" className="space-y-3">
      <div>
        <h2 id="titulo-regras" className="text-xl font-extrabold tracking-tight">
          regras
        </h2>
        <p className="text-sm text-ink-muted">
          nascem quando você corrige um lançamento no extrato e marca “sempre que”. valem para o que
          já existe e para o que chegar. a correção manual sempre vence.
        </p>
      </div>
      {rules.isError && (
        <ErrorState title="Não foi possível carregar as regras." onRetry={rules.refetch} />
      )}
      {rules.isSuccess && rules.data.length === 0 && (
        <EmptyState
          title={
            <>
              nenhuma regra ainda. no extrato, corrija um lançamento e marque &quot;sempre
              que&quot;.
            </>
          }
        />
      )}
      {rules.isSuccess && rules.data.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {rules.data.map((rule) => (
            <RuleRow
              key={rule.id}
              rule={rule}
              text={describeRule(rule, categories, people.data ?? [])}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export function CategoriesPage() {
  const categories = useCategories();
  const summary = useMonthSummary(toCivilDate().slice(0, 7));
  const reduce = useReducedMotion();
  const list = categories.data ?? [];

  return (
    <section className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">categorias</h1>
        <p className="mt-1 max-w-xl text-ink-muted">
          para onde vai e de onde vem o dinheiro. arquivar tira a categoria do seletor, mas ela
          continua nos lançamentos antigos.
        </p>
      </div>

      <NewCategoryForm />

      {categories.isPending && (
        <Loading label="carregando as categorias">
          <SkeletonList rows={5} />
        </Loading>
      )}
      {categories.isError && (
        <ErrorState title="Não foi possível carregar as categorias." onRetry={categories.refetch} />
      )}
      {categories.isSuccess && (
        <motion.div
          variants={FIRST_LOAD}
          initial={reduce ? false : 'hidden'}
          animate="shown"
          className="space-y-4"
        >
          {(['EXPENSE', 'INCOME'] as const).map((kind) => {
            const group = list.filter((category) => category.kind === kind);
            if (group.length === 0) return null;
            return <KindPanel key={kind} kind={kind} categories={group} summary={summary} />;
          })}
        </motion.div>
      )}

      <RulesSection categories={list} />
    </section>
  );
}
