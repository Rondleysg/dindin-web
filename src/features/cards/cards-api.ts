import { api } from '@shared/lib/api-client';
import { type IMovement } from '@features/movements/movements-api';
import { type ISplit } from '@features/people/people-api';

export type IBillState = 'CLOSED' | 'OPEN' | 'FUTURE';
export type IBillPayment = 'PAID' | 'PARTIAL' | 'UNPAID' | 'OVERDUE';

export interface IBillSummary {
  /** Competência (`YYYY-MM`): o mês do vencimento. */
  readonly month: string;
  readonly state: IBillState;
  /** `BANK` = fechada pelo banco; `DERIVED` = calculada dos lançamentos. */
  readonly source: 'BANK' | 'DERIVED';
  readonly closeDate: string;
  readonly dueDate: string;
  /** Positivo = devido. */
  readonly totalCents: number;
  readonly itemsCents: number;
  readonly minimumCents: number | null;
  readonly charges: readonly { readonly type: string; readonly amountCents: number }[];
  readonly paidCents: number | null;
  readonly payment: IBillPayment | null;
  readonly movementCount: number;
  readonly projectedCount: number;
  /** Assinaturas esperadas que ainda não cobraram. */
  readonly expectedCount: number;
}

export interface ICard {
  readonly id: string;
  readonly name: string;
  readonly numberLast4: string | null;
  /** O banco do cartão: nome, logo e cor (hex sem `#`). */
  readonly institution: {
    readonly name: string;
    readonly imageUrl: string | null;
    readonly primaryColor: string | null;
  } | null;
  readonly brand: string | null;
  readonly limitCents: number | null;
  readonly availableCents: number | null;
  readonly usedCents: number | null;
  readonly openBill: IBillSummary | null;
  readonly lastClosedBill: IBillSummary | null;
}

export type IBillItem =
  | { readonly kind: 'MOVEMENT'; readonly movement: IMovement; readonly purchaseKey: string | null }
  | {
      readonly kind: 'PROJECTED';
      readonly purchaseKey: string;
      readonly description: string;
      /** O apelido da compra. Sem ele, vale o nome do banco. */
      readonly label?: string | null;
      readonly amountCents: number;
      readonly installment: { readonly number: number; readonly total: number };
    }
  | {
      readonly kind: 'EXPECTED';
      readonly recurrenceId: string;
      readonly description: string;
      /** O dia em que a cobrança é esperada. */
      readonly date: string;
      readonly amountCents: number;
    };

export interface IPurchase {
  readonly key: string;
  readonly description: string;
  readonly purchaseDate: string | null;
  readonly totalInstallments: number;
  readonly isRefund: boolean;
  readonly isRefunded: boolean;
  /** No sinal do lançamento: a compra é negativa. */
  readonly estimatedTotalCents: number;
  readonly installments: readonly {
    readonly number: number;
    readonly month: string | null;
    readonly amountCents: number;
    readonly kind: 'REAL' | 'PROJECTED';
    readonly movementId: string | null;
  }[];
  /** O rateio da compra, que vale para todas as parcelas. */
  readonly split: ISplit | null;
}

export interface IBillDetail {
  readonly card: ICard;
  readonly bill: IBillSummary;
  readonly previousMonth: string | null;
  readonly nextMonth: string | null;
  readonly items: readonly IBillItem[];
  readonly purchases: readonly IPurchase[];
}

export async function listCards(): Promise<readonly ICard[]> {
  return (await api.get<{ cards: ICard[] }>('/cards')).cards;
}

export function listBills(
  cardId: string,
): Promise<{ readonly card: ICard; readonly bills: readonly IBillSummary[] }> {
  return api.get(`/cards/${encodeURIComponent(cardId)}/bills`);
}

export function getBill(cardId: string, month: string): Promise<IBillDetail> {
  return api.get(`/cards/${encodeURIComponent(cardId)}/bills/${encodeURIComponent(month)}`);
}

/** O cartão como aparece na tela: "platinum •• 4019". */
export function cardLabel(card: Pick<ICard, 'name' | 'numberLast4'>): string {
  return card.numberLast4 ? `${card.name} •• ${card.numberLast4}` : card.name;
}
