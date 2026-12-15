import { api } from '@shared/lib/api-client';

export type IClassification =
  | 'EXPENSE'
  | 'INCOME'
  | 'PERSON_REPAYMENT'
  | 'CARD_BILL_PAYMENT'
  | 'OWN_TRANSFER'
  | 'REFUND'
  | 'LOAN_DISBURSEMENT'
  | 'LOAN_REPAYMENT'
  | 'COLLECTION'
  | 'UNCLASSIFIED'
  | 'IGNORED';

/**
 * Uma parte de um Pix dividido (`COLLECTION`): quanto foi para um empréstimo
 * ou para a dívida de uma pessoa.
 */
export type IAllocation =
  | { readonly kind: 'LOAN'; readonly loanId: string; readonly amountCents: number }
  | { readonly kind: 'PERSON'; readonly personId: string; readonly amountCents: number };

export type IAnnotationSource = 'DEFAULT' | 'DETECTION' | 'RULE' | 'RECURRENCE' | 'MANUAL';

export interface IAnnotation {
  readonly classification: IClassification;
  readonly classificationSource: IAnnotationSource;
  readonly categoryId: string | null;
  readonly categorySource: IAnnotationSource | null;
  readonly ruleId: string | null;
  /** O outro lado de um pagamento de fatura ou de uma transferência minha. */
  readonly linkedMovementId: string | null;
  /** Num recebimento de pessoa, quem pagou. */
  readonly personId: string | null;
  readonly personSource: IAnnotationSource | null;
  /** Num empréstimo (o dinheiro que saiu ou a parcela que voltou), qual. */
  readonly loanId: string | null;
  readonly loanSource: IAnnotationSource | null;
  /** A assinatura ou receita recorrente de que ele é a ocorrência. */
  readonly recurrenceId: string | null;
  readonly recurrenceMonth: string | null;
  readonly needsReview: boolean;
}

export interface ICategory {
  readonly id: string;
  readonly name: string;
  readonly kind: 'EXPENSE' | 'INCOME';
  readonly color: string;
  readonly archived: boolean;
}

export type IRuleField = 'DESCRIPTION' | 'COUNTERPARTY';

export interface IRule {
  readonly id: string;
  readonly field: IRuleField;
  readonly contains: string;
  readonly direction: 'OUT' | 'IN';
  readonly classification: IClassification | null;
  readonly categoryId: string | null;
  /** Regra "contraparte → pessoa". */
  readonly personId: string | null;
  readonly createdAt: string;
}

/** Devolve o campo ao automático (desfaz a correção manual). */
export const AUTO = 'AUTO';

export interface IAnnotationInput {
  readonly classification?: IClassification | typeof AUTO;
  /** `null` = "sem categoria"; {@link AUTO} = automático. */
  readonly categoryId?: string | null;
  /** Quem pagou, num recebimento; {@link AUTO} = automático. */
  readonly personId?: string;
}

export interface IAnnotateInput extends IAnnotationInput {
  /** O empréstimo da parcela ou do dinheiro emprestado; {@link AUTO} = automático. */
  readonly loanId?: string;
  /** As partes de um Pix dividido; `null` desfaz a divisão. */
  readonly allocations?: readonly IAllocation[] | null;
  readonly rule?: { readonly field: IRuleField; readonly contains: string };
}

export async function listCategories(): Promise<readonly ICategory[]> {
  const { categories } = await api.get<{ categories: ICategory[] }>('/categories');
  return categories;
}

export async function createCategory(input: {
  readonly name: string;
  readonly kind: ICategory['kind'];
}): Promise<ICategory> {
  const { category } = await api.post<{ category: ICategory }>('/categories', input);
  return category;
}

export async function updateCategory(
  id: string,
  input: { readonly name?: string; readonly archived?: boolean },
): Promise<ICategory> {
  const { category } = await api.patch<{ category: ICategory }>(
    `/categories/${encodeURIComponent(id)}`,
    input,
  );
  return category;
}

export async function listRules(): Promise<readonly IRule[]> {
  const { rules } = await api.get<{ rules: IRule[] }>('/rules');
  return rules;
}

export function deleteRule(id: string): Promise<void> {
  return api.delete(`/rules/${encodeURIComponent(id)}`);
}

export function annotateMovement(
  id: string,
  input: IAnnotateInput,
): Promise<{ rule: IRule | null }> {
  return api.patch(`/movements/${encodeURIComponent(id)}/annotation`, input);
}

export function annotateMovements(
  ids: readonly string[],
  input: IAnnotationInput,
): Promise<{ updated: number }> {
  return api.patch('/movements/annotations', { ids, ...input });
}
