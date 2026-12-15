import { api } from '@shared/lib/api-client';
import {
  type IAllocation,
  type IAnnotation,
  type IClassification,
} from '@features/classification/classification-api';
import { type ISplit } from '@features/people/people-api';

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
  /** A hora em São Paulo (`HH:mm`); `null` quando o banco só mandou o dia. */
  readonly time?: string | null;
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
  /** O rateio que vale: o do movimento, ou o da compra de que ele é parcela. */
  readonly split: ISplit | null;
  /** O nome que eu dei: o dele, ou o da compra de que ele é parcela. Sem ele, vale o do banco. */
  readonly label?: string | null;
  /** A compra de que ele é parcela: o rateio soma o total estimado dela. */
  readonly purchase: {
    readonly key: string;
    readonly totalInstallments: number;
    readonly estimatedTotalCents: number;
  } | null;
  /** As partes de um Pix dividido; ausente ou `null` fora dele. */
  readonly allocations?: readonly IAllocation[] | null;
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
  /** Busca na descrição e em quem pagou ou recebeu. */
  readonly q?: string;
}

export interface IMovementDaySummary {
  readonly date: string;
  readonly inCents: number;
  /** Positivo: o que saiu. */
  readonly outCents: number;
  readonly count: number;
}

/**
 * O que entrou e saiu no recorte, no total e por dia. Pagamento de fatura,
 * transferência entre as minhas contas e ignorados contam em `count`, mas não
 * nas somas.
 */
export interface IMovementSummary {
  readonly inCents: number;
  readonly outCents: number;
  readonly count: number;
  readonly days: readonly IMovementDaySummary[];
  readonly axis: 'MOVEMENT_DATE';
}

export function getMovementSummary(filters: IMovementFilters): Promise<IMovementSummary> {
  return api.get<IMovementSummary>('/movements/summary', { searchParams: { ...filters } });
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
  /** Recebimento em dinheiro: de quem. */
  readonly personId?: string;
  /** Parcela recebida ou dinheiro emprestado em espécie: de qual empréstimo. */
  readonly loanId?: string;
}

export async function createManualMovement(input: INewManualMovement): Promise<IMovement> {
  const { movement } = await api.post<{ movement: IMovement }>('/movements', input);
  return movement;
}

/** Dá (ou, com `null`, tira) o apelido; numa parcela, vale para a compra inteira. */
export async function setLabel(movementId: string, label: string | null): Promise<void> {
  await api.put(`/movements/${encodeURIComponent(movementId)}/label`, { label });
}

export function deleteMovement(id: string): Promise<void> {
  return api.delete(`/movements/${encodeURIComponent(id)}`);
}
