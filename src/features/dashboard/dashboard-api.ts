import { api } from '@shared/lib/api-client';
import { type IOccurrence, type IRecurrenceKind } from '@features/recurrences/recurrences-api';

/**
 * Em que eixo de tempo cada número foi contado:
 * - `MOVEMENT_DATE`: a data do lançamento (a compra, não a fatura);
 * - `COMPETENCIA`: o mês a que a conta pertence (a fatura que vence no mês);
 * - `CASH_DATE`: o dia em que o dinheiro entrou ou saiu;
 * - `LIFETIME`: tudo, de qualquer mês.
 */
export type ITimeAxis = 'MOVEMENT_DATE' | 'COMPETENCIA' | 'CASH_DATE' | 'LIFETIME';

export interface ISummaryBill {
  readonly cardId: string;
  readonly cardName: string;
  readonly dueDate: string;
  readonly state: 'CLOSED' | 'OPEN' | 'FUTURE';
  readonly totalCents: number;
  readonly paidCents: number | null;
  readonly expectedCount: number;
}

export interface IMonthSummary {
  readonly month: string;
  readonly startDate: string | null;
  /** O mês inteiro é de antes da data de início: só histórico. */
  readonly beforeStart: boolean;
  readonly income: {
    readonly receivedCents: number;
    readonly expectedCents: number;
    readonly axis: 'CASH_DATE';
  };
  readonly myExpense: {
    readonly totalCents: number;
    readonly othersCents: number;
    readonly myCents: number;
    readonly axis: 'MOVEMENT_DATE';
  };
  readonly bills: {
    readonly dueCents: number;
    readonly paidCents: number;
    readonly remainingCents: number;
    readonly items: readonly ISummaryBill[];
    readonly axis: 'COMPETENCIA';
  };
  readonly otherExpenses: {
    readonly spentCents: number;
    readonly expectedCents: number;
    readonly axis: 'MOVEMENT_DATE';
  };
  readonly people: {
    readonly expectedCents: number;
    readonly receivedCents: number;
    readonly outstandingCents: number;
  };
  /** Empréstimos a juros: as parcelas do mês, o que voltou e o que saiu emprestado. */
  readonly loans: {
    readonly expectedCents: number;
    readonly receivedCents: number;
    readonly lentCents: number;
  };
  readonly leftover: { readonly realizedCents: number; readonly projectedCents: number };
  readonly categories: {
    readonly items: readonly {
      readonly categoryId: string | null;
      readonly name: string;
      readonly color: string | null;
      readonly cents: number;
    }[];
    readonly totalCents: number;
    readonly axis: 'MOVEMENT_DATE';
  };
  readonly recurrences: readonly {
    readonly recurrenceId: string;
    readonly name: string;
    readonly kind: IRecurrenceKind;
    readonly occurrence: IOccurrence;
  }[];
}

export async function getMonthSummary(month: string): Promise<IMonthSummary> {
  return api.get<IMonthSummary>('/dashboard', { searchParams: { month } });
}
