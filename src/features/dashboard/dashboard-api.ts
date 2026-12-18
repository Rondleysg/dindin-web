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
    /** Entradas do mês ainda sem classificação: não contam como receita nem na sobra. */
    readonly unclassifiedCents: number;
    readonly unclassifiedCount: number;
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
  /**
   * O saldo do mês nas contas: o que entrou menos o que saiu, sem depender de
   * classificação. O que foi para caixinhas ou contas suas fora do Dindin
   * fica à parte, em `ownTransfersCents` (negativo quando saiu).
   */
  readonly cash: {
    readonly inCents: number;
    readonly outCents: number;
    readonly balanceCents: number;
    readonly ownTransfersCents: number;
    readonly axis: 'CASH_DATE';
  };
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

export interface IPaceDay {
  readonly day: number;
  /** O meu gasto acumulado até o dia; `null` depois de hoje. */
  readonly cents: number | null;
  /** A média dos meses anteriores no mesmo dia. */
  readonly averageCents: number;
}

export type IUpcomingKind = 'BILL' | 'EXPENSE' | 'INCOME' | 'LOAN' | 'PERSON';

export interface IUpcomingItem {
  readonly date: string;
  readonly kind: IUpcomingKind;
  readonly title: string;
  /** Com sinal: positivo entra, negativo sai. */
  readonly amountCents: number;
  readonly ref: {
    readonly cardId?: string;
    readonly month?: string;
    readonly recurrenceId?: string;
    readonly loanId?: string;
    readonly personId?: string;
  };
}

export type IInsightTone = 'POSITIVE' | 'ATTENTION' | 'NEGATIVE';

/** Um aviso que um assistente (o Claude, pelo MCP) deixou na tela inicial. */
export interface IAssistantInsight {
  readonly id: string;
  readonly tone: IInsightTone;
  readonly text: string;
  /** O nome da chave ou do app que escreveu. */
  readonly author: string;
  readonly createdAt: string;
  /** O último dia na fila, AAAA-MM-DD. */
  readonly expiresOn: string;
}

/** O início: o resumo do mês e o que dá retorno sobre ele. */
/**
 * O mês que vem: a receita e as parcelas de empréstimo que vencem nele, menos
 * a minha parte das faturas que vencem nele e as contas fora do cartão.
 */
export interface INextMonth {
  readonly month: string;
  readonly incomeCents: number;
  readonly loansCents: number;
  readonly bills: readonly {
    readonly cardId: string;
    readonly cardName: string;
    readonly dueDate: string;
    readonly totalCents: number;
    readonly othersCents: number;
    readonly myCents: number;
  }[];
  readonly myBillsCents: number;
  readonly otherExpensesCents: number;
  readonly committedCents: number;
  readonly freeCents: number;
}

export interface IDashboard extends IMonthSummary {
  readonly previous: {
    readonly month: string;
    readonly leftoverRealizedCents: number;
    readonly myExpenseCents: number;
    readonly categories: readonly { readonly categoryId: string | null; readonly cents: number }[];
  };
  readonly trend: readonly {
    readonly month: string;
    readonly incomeCents: number;
    readonly myExpenseCents: number;
    readonly leftoverCents: number;
    /** O saldo do mês nas contas, classificado ou não. */
    readonly cashBalanceCents: number;
  }[];
  readonly pace: {
    readonly days: readonly IPaceDay[];
    readonly today: number | null;
    readonly spentCents: number;
    readonly averageToDateCents: number;
    readonly baseMonths: number;
  };
  /** Agora, seja qual for o mês escolhido. */
  readonly wealth: {
    readonly accountsCents: number;
    /** O saldo dos investimentos lidos do banco, não resgatados. */
    readonly investmentsCents: number;
    readonly cardsOwedCents: number;
    readonly loansCents: number;
    readonly peopleCents: number;
    readonly netCents: number;
  };
  /** De hoje a 6 dias, seja qual for o mês escolhido. */
  readonly upcoming: {
    readonly from: string;
    readonly to: string;
    readonly items: readonly IUpcomingItem[];
    readonly inCents: number;
    readonly outCents: number;
  };
  readonly insights: readonly {
    readonly code: string;
    readonly tone: IInsightTone;
    readonly text: string;
  }[];
  /** Agora: os avisos que um assistente escreveu pelo MCP, do mais recente ao mais antigo. */
  readonly assistantInsights: readonly IAssistantInsight[];
  /** Agora: entradas sem classificação que voltam todo mês e parecem receita. */
  readonly incomeSuggestions: readonly IIncomeSuggestion[];
  /** Só no mês corrente: quanto do mês que vem já está comprometido. */
  readonly nextMonth: INextMonth | null;
  /** O que dava para não pagar: o mês e os 12 meses até ele. */
  readonly avoidableCosts: {
    readonly items: readonly {
      readonly kind: string;
      readonly name: string;
      readonly monthCents: number;
      readonly monthCount: number;
      readonly periodCents: number;
    }[];
    readonly monthCents: number;
    readonly periodCents: number;
    readonly periodFrom: string;
    readonly axis: ITimeAxis;
  };
}

export interface IIncomeSuggestion {
  readonly name: string;
  readonly accountId: string;
  readonly contains: string;
  readonly amountCents: number;
  readonly dayOfMonth: number;
  readonly tolerancePercent: number;
  readonly months: number;
}

export async function getMonthSummary(month: string): Promise<IDashboard> {
  return api.get<IDashboard>('/dashboard', { searchParams: { month } });
}
