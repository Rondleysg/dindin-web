import { api } from '@shared/lib/api-client';

export interface IBalance {
  /** O saldo inicial, copiado à mão na data de início. */
  readonly openingCents: number;
  /** Saldo inicial + as partes que já venceram. */
  readonly dueCents: number;
  /** As partes que ainda vão vencer, inclusive as projetadas. */
  readonly upcomingCents: number;
  readonly paidCents: number;
  /** Venceu e não foi pago. */
  readonly overdueCents: number;
  /** Tudo o que falta. Negativo = a pessoa tem crédito. */
  readonly outstandingCents: number;
}

/** Uma linha da cobrança: o que falta de uma parte, de uma parcela ou do saldo anterior. */
export interface IMonthItem {
  readonly kind: 'OPENING' | 'SHARE' | 'LOAN';
  readonly description: string;
  readonly dueDate: string;
  /** O que falta pagar dela. */
  readonly amountCents: number;
  /** O valor cheio, antes do que já foi pago. */
  readonly totalCents: number;
  readonly installment: { readonly number: number; readonly total: number } | null;
  /** Já venceu: antes do mês, ou antes de hoje. */
  readonly overdue: boolean;
  readonly projected: boolean;
  readonly loan: { readonly id: string; readonly principalCents: number } | null;
}

/** Quanto cobrar de uma pessoa num mês, e por quê. */
export interface IPersonMonth {
  /** `YYYY-MM`. */
  readonly month: string;
  /** O que vence no mês mais o que ficou de antes, já descontado o que foi pago. */
  readonly toChargeCents: number;
  /** O que vence no mês e ainda não venceu. */
  readonly dueCents: number;
  /** O que já venceu, antes do mês ou antes de hoje. */
  readonly overdueCents: number;
  /** O que ela pagou a mais no rateio. Não abate empréstimo. */
  readonly creditCents: number;
  readonly nextDueDate: string | null;
  /** Em ordem de vencimento. */
  readonly items: readonly IMonthItem[];
}

export interface IPerson {
  readonly id: string;
  readonly name: string;
  readonly openingBalanceCents: number;
  readonly archived: boolean;
  readonly balance: IBalance;
  /** A cobrança do mês pedido (o atual, sem pedido). */
  readonly month: IPersonMonth;
}

export interface IScheduleEntry {
  readonly scope: 'MOVEMENT' | 'PURCHASE';
  readonly key: string;
  readonly accountId: string;
  readonly description: string;
  readonly dueDate: string;
  /** Positivo = a pessoa me deve; negativo = crédito dela (estorno). */
  readonly amountCents: number;
  readonly installment: { readonly number: number; readonly total: number } | null;
  readonly projected: boolean;
  readonly movementId: string | null;
}

export interface IRepayment {
  readonly movementId: string;
  readonly date: string;
  /** Positivo = a pessoa me pagou. */
  readonly amountCents: number;
  readonly description: string;
  /** Num Pix dividido, o valor inteiro recebido; `amountCents` é só a parte da pessoa. */
  readonly receivedCents?: number | null;
}

export interface IPersonDetail {
  readonly person: IPerson;
  readonly startDate: string | null;
  readonly schedule: readonly IScheduleEntry[];
  readonly repayments: readonly IRepayment[];
}

export interface ISettings {
  readonly startDate: string | null;
}

/** Uma parte do rateio. `personId: null` é a minha. */
export interface IShare {
  readonly personId: string | null;
  readonly amountCents: number;
}

/**
 * O rateio que vale para um lançamento. `RECURRENCE` é o padrão da assinatura
 * de que ele é a cobrança: vale até alguém ratear o lançamento à mão.
 */
export interface ISplit {
  readonly scope: 'MOVEMENT' | 'PURCHASE' | 'RECURRENCE';
  readonly purchaseKey: string | null;
  readonly shares: readonly IShare[];
}

const monthQuery = (month?: string): string => (month ? `?month=${encodeURIComponent(month)}` : '');

export async function listPeople(month?: string): Promise<readonly IPerson[]> {
  return (await api.get<{ people: IPerson[] }>(`/people${monthQuery(month)}`)).people;
}

export function getPerson(id: string, month?: string): Promise<IPersonDetail> {
  return api.get(`/people/${encodeURIComponent(id)}${monthQuery(month)}`);
}

export async function createPerson(input: {
  readonly name: string;
  readonly openingBalanceCents?: number;
}): Promise<IPerson> {
  return (await api.post<{ person: IPerson }>('/people', input)).person;
}

export async function updatePerson(
  id: string,
  input: {
    readonly name?: string;
    readonly openingBalanceCents?: number;
    readonly archived?: boolean;
  },
): Promise<IPerson> {
  return (await api.patch<{ person: IPerson }>(`/people/${encodeURIComponent(id)}`, input)).person;
}

export async function getSettings(): Promise<ISettings> {
  return (await api.get<{ settings: ISettings }>('/settings')).settings;
}

export async function updateSettings(input: {
  readonly startDate: string | null;
}): Promise<ISettings> {
  return (await api.patch<{ settings: ISettings }>('/settings', input)).settings;
}

export async function setSplit(movementId: string, shares: readonly IShare[]): Promise<ISplit> {
  return (
    await api.put<{ split: ISplit }>(`/movements/${encodeURIComponent(movementId)}/split`, {
      shares,
    })
  ).split;
}

export function removeSplit(movementId: string): Promise<void> {
  return api.delete(`/movements/${encodeURIComponent(movementId)}/split`);
}
