import { api } from '@shared/lib/api-client';

export type IMovementMethod =
  | 'PIX'
  | 'TED'
  | 'DOC'
  | 'TRANSFER'
  | 'BOLETO'
  | 'CARD'
  | 'BILL_PAYMENT'
  | 'FEE'
  | 'WITHDRAWAL'
  | 'DEPOSIT'
  | 'REFUND'
  | 'OTHER';

export interface IMovement {
  readonly id: string;
  readonly accountId: string;
  /** Data civil (`YYYY-MM-DD`) em São Paulo. */
  readonly date: string;
  /** Negativo sai, positivo entra. */
  readonly amountCents: number;
  readonly description: string;
  readonly status: 'PENDING' | 'POSTED';
  readonly method: IMovementMethod;
  readonly counterpartyName: string | null;
  readonly installment: { readonly number: number; readonly total: number } | null;
  readonly billId: string | null;
}

export interface IMovementPage {
  readonly items: readonly IMovement[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

export interface IMovementFilters {
  readonly accountId?: string;
  readonly from?: string;
  readonly to?: string;
  readonly status?: 'PENDING' | 'POSTED';
}

export const MOVEMENTS_PAGE_SIZE = 50;

export function listMovements(filters: IMovementFilters, page: number): Promise<IMovementPage> {
  return api.get<IMovementPage>('/movements', {
    searchParams: { ...filters, page, pageSize: MOVEMENTS_PAGE_SIZE },
  });
}
