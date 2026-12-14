import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { clsx } from 'clsx';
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

function CategoryRow({ category }: { readonly category: ICategory }) {
  const update = useUpdateCategory();
  return (
    <li className="flex items-center justify-between gap-3 px-5 py-3">
      <span className={clsx('flex items-center gap-2', category.archived && 'text-ink-muted')}>
        <span
          aria-hidden="true"
          className="inline-block size-3 rounded-full"
          style={{ backgroundColor: category.color }}
        />
        <span className="font-semibold">{category.name}</span>
        {category.archived && <Badge>arquivada</Badge>}
      </span>
      <Button
        variant="ghost"
        className="h-9 px-4"
        loading={update.isPending}
        aria-label={`${category.archived ? 'desarquivar' : 'arquivar'} ${category.name}`}
        onClick={() => update.mutate({ id: category.id, input: { archived: !category.archived } })}
      >
        {category.archived ? 'desarquivar' : 'arquivar'}
      </Button>
    </li>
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

function RulesSection({ categories }: { readonly categories: readonly ICategory[] }) {
  const rules = useRules();
  const people = usePeople();
  const remove = useDeleteRule();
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
        <EmptyState title={<>nenhuma regra ainda.</>} />
      )}
      {rules.isSuccess && rules.data.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
          {rules.data.map((rule) => (
            <li key={rule.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <span className="text-sm">{describeRule(rule, categories, people.data ?? [])}</span>
              <Button
                variant="ghost"
                className="h-9 shrink-0 px-4 text-negative"
                aria-label={`apagar a regra “${rule.contains}”`}
                onClick={() => remove.mutate(rule.id)}
              >
                apagar
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function CategoriesPage() {
  const categories = useCategories();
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
      {(['EXPENSE', 'INCOME'] as const).map((kind) => {
        const group = list.filter((category) => category.kind === kind);
        if (group.length === 0) return null;
        const title = kind === 'EXPENSE' ? 'gastos' : 'receitas';
        return (
          <section key={kind} aria-label={title} className="space-y-2">
            <h2 className="px-1 text-sm font-semibold text-ink-muted">{title}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
              {group.map((category) => (
                <CategoryRow key={category.id} category={category} />
              ))}
            </ul>
          </section>
        );
      })}

      <RulesSection categories={list} />
    </section>
  );
}
