import { centsToInput, parseCents } from '@shared/lib/format';
import { type IAllocation } from './classification-api';

/** Uma linha do editor: para onde vai (`loan:<id>` ou `person:<id>`) e quanto, como digitado. */
export interface IAllocationRow {
  readonly key: number;
  readonly target: string;
  readonly amount: string;
}

/** As linhas a partir das partes já salvas. */
export function rowsOf(allocations: readonly IAllocation[] | null | undefined): IAllocationRow[] {
  const rows = (allocations ?? []).map((allocation, index) => ({
    key: index,
    target:
      allocation.kind === 'LOAN' ? `loan:${allocation.loanId}` : `person:${allocation.personId}`,
    amount: centsToInput(allocation.amountCents),
  }));
  return rows.length > 0 ? rows : [{ key: 0, target: '', amount: '' }];
}

/** Um campo vazio vale zero; o que não é valor vale `null`. */
export function centsOf(text: string): number | null {
  return text.trim() === '' ? 0 : parseCents(text);
}

export type IAllocationsResult =
  | { readonly ok: true; readonly allocations: IAllocation[] }
  | { readonly ok: false; readonly error: string };

/** Confere as linhas e as transforma em partes para a API. */
export function toAllocations(
  rows: readonly IAllocationRow[],
  totalCents: number,
  formatCents: (cents: number) => string,
): IAllocationsResult {
  const filled = rows.filter((row) => row.target !== '' || row.amount.trim() !== '');
  if (filled.some((row) => row.target === '')) {
    return { ok: false, error: 'Escolha para onde vai cada parte.' };
  }
  const parsed = filled.map((row) => ({ ...row, cents: centsOf(row.amount) }));
  if (parsed.some((row) => row.cents === null || row.cents <= 0)) {
    return { ok: false, error: 'Use valores como 12,50 em cada parte.' };
  }
  if (parsed.length === 0) {
    return { ok: false, error: 'Diga para quem vai pelo menos uma parte.' };
  }
  const allocated = parsed.reduce((sum, row) => sum + (row.cents ?? 0), 0);
  if (allocated > totalCents) {
    return {
      ok: false,
      error: `As partes passam do valor recebido em ${formatCents(allocated - totalCents)}.`,
    };
  }
  return {
    ok: true,
    allocations: parsed.map((row) => {
      const [kind, id = ''] = row.target.split(':');
      return kind === 'loan'
        ? { kind: 'LOAN' as const, loanId: id, amountCents: row.cents ?? 0 }
        : { kind: 'PERSON' as const, personId: id, amountCents: row.cents ?? 0 };
    }),
  };
}
