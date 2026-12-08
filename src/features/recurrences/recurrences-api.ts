import { api } from '@shared/lib/api-client';
import { type IShare } from '@features/people/people-api';

export type IRecurrenceKind = 'EXPENSE' | 'INCOME';

/**
 * - `SEEN`: o movimento chegou;
 * - `EXPECTED`: ainda não chegou e o mês não acabou (`late` se o dia já passou);
 * - `MISSED`: o mês acabou e não chegou.
 */
export type IOccurrenceStatus = 'SEEN' | 'EXPECTED' | 'MISSED';

export interface IOccurrence {
  readonly recurrenceId: string;
  readonly month: string;
  readonly expectedDate: string;
  readonly status: IOccurrenceStatus;
  readonly late: boolean;
  /** O real, quando vista; o esperado, quando não. Positivo. */
  readonly amountCents: number;
  readonly movementId: string | null;
  /** A data real, quando vista. */
  readonly date: string | null;
  readonly accountId: string | null;
}

/** Uma assinatura (gasto) ou receita recorrente. */
export interface IRecurrence {
  readonly id: string;
  readonly kind: IRecurrenceKind;
  readonly name: string;
  /** Positivo, nos dois tipos. */
  readonly amountCents: number;
  readonly dayOfMonth: number;
  /** `null` = em qualquer conta. */
  readonly accountId: string | null;
  /** O trecho da descrição que reconhece o movimento. */
  readonly contains: string;
  readonly tolerancePercent: number;
  readonly categoryId: string | null;
  /** O rateio padrão de cada cobrança, no valor da assinatura. Só em gasto. */
  readonly shares: readonly IShare[] | null;
  readonly startMonth: string | null;
  readonly endMonth: string | null;
  readonly createdAt: string;
  /** Do mês de cinco meses atrás até o próximo. */
  readonly occurrences: readonly IOccurrence[];
}

export interface IRecurrenceInput {
  readonly name: string;
  readonly amountCents: number;
  readonly dayOfMonth: number;
  readonly accountId: string | null;
  readonly contains: string;
  readonly tolerancePercent: number;
  readonly categoryId: string | null;
  readonly shares: readonly IShare[] | null;
  readonly startMonth: string | null;
  readonly endMonth: string | null;
}

export async function listRecurrences(): Promise<readonly IRecurrence[]> {
  const { recurrences } = await api.get<{ recurrences: IRecurrence[] }>('/recurrences');
  return recurrences;
}

export async function createRecurrence(
  input: IRecurrenceInput & { readonly kind: IRecurrenceKind },
): Promise<IRecurrence> {
  const { recurrence } = await api.post<{ recurrence: IRecurrence }>('/recurrences', input);
  return recurrence;
}

export async function updateRecurrence(
  id: string,
  input: Partial<IRecurrenceInput>,
): Promise<IRecurrence> {
  const { recurrence } = await api.patch<{ recurrence: IRecurrence }>(`/recurrences/${id}`, input);
  return recurrence;
}

export async function deleteRecurrence(id: string): Promise<void> {
  await api.delete(`/recurrences/${id}`);
}
