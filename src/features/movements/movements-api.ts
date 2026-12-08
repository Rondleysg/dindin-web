import { api } from '@shared/lib/api-client';
import {
  type IAnnotation,
  type IClassification,
} from '@features/classification/classification-api';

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
  /** Digitado por mim, numa conta manual. */
  readonly isManual: boolean;
  readonly annotation: IAnnotation;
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
  /** Só a fila de revisão. */
  readonly review?: boolean;
  readonly classification?: IClassification;
  /** `none` = sem categoria. */
  readonly categoryId?: string;
}

export const MOVEMENTS_PAGE_SIZE = 50;

export function listMovements(
  filters: IMovementFilters,
  page: number,
  pageSize = MOVEMENTS_PAGE_SIZE,
): Promise<IMovementPage> {
  return api.get<IMovementPage>('/movements', {
    searchParams: { ...filters, page, pageSize },
  });
}

export interface INewManualMovement {
  readonly accountId: string;
  readonly date: string;
  readonly amountCents: number;
  readonly description: string;
  readonly categoryId?: string;
}

export async function createManualMovement(input: INewManualMovement): Promise<IMovement> {
  const { movement } = await api.post<{ movement: IMovement }>('/movements', input);
  return movement;
}

export function deleteMovement(id: string): Promise<void> {
  return api.delete(`/movements/${encodeURIComponent(id)}`);
}
