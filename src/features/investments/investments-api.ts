import { api } from '@shared/lib/api-client';

export interface IInvestmentTransaction {
  readonly providerTransactionId: string;
  /** `BUY` (aplicação), `SELL` (resgate) ou outro tipo que o banco mande. */
  readonly type: string;
  readonly date: string;
  readonly amountCents: number;
  readonly netAmountCents: number | null;
  readonly chargesCents: number;
}

export interface IInvestmentRate {
  readonly rate: number | null;
  readonly rateType: string | null;
  readonly fixedAnnualRate: number | null;
}

export interface IActiveInvestment extends IInvestmentRate {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly subtype: string | null;
  readonly institution: string | null;
  readonly issuer: string | null;
  readonly balanceCents: number;
  readonly investedCents: number | null;
  readonly profitCents: number | null;
  readonly lastMonthRate: number | null;
  readonly lastTwelveMonthsRate: number | null;
  readonly purchaseDate: string | null;
  readonly dueDate: string | null;
  readonly transactions: readonly IInvestmentTransaction[];
}

/** Uma caixinha da conta: o banco manda o saldo e o rendimento, sem aplicações. */
export interface IReserve {
  readonly id: string;
  /** O nome que eu dei; `null` quando o banco não manda. */
  readonly name: string | null;
  readonly accountName: string;
  readonly institution: string | null;
  readonly balanceCents: number;
  readonly rate: number | null;
  readonly rateType: string | null;
}

export interface IClosedInvestment extends IInvestmentRate {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly subtype: string | null;
  readonly institution: string | null;
  readonly investedCents: number | null;
  readonly receivedCents: number;
  readonly chargesCents: number;
  readonly profitCents: number | null;
  readonly openedOn: string | null;
  readonly closedOn: string | null;
  readonly days: number | null;
  readonly transactions: readonly IInvestmentTransaction[];
}

export interface IInvestmentMove {
  readonly investmentId: string;
  readonly name: string;
  readonly type: 'BUY' | 'SELL';
  readonly date: string;
  readonly amountCents: number;
  readonly netAmountCents: number | null;
  readonly chargesCents: number;
}

export interface IInvestmentOverview {
  readonly totalCents: number;
  readonly investedCents: number;
  readonly profitCents: number;
  readonly profitKnown: 'ALL' | 'SOME' | 'NONE';
  readonly byType: readonly { readonly key: string; readonly cents: number }[];
  readonly byInstitution: readonly { readonly name: string; readonly cents: number }[];
  readonly evolution: readonly { readonly date: string; readonly cents: number }[];
  /**
   * Quanto os investimentos renderam entre a primeira e a última foto, sem as
   * caixinhas (o banco não manda as entradas e saídas delas). Nulo com menos de
   * dois dias de foto ou sem investimento com dinheiro no período.
   */
  readonly yieldSince: {
    readonly from: string;
    readonly to: string;
    readonly cents: number;
    readonly scope: 'INVESTMENTS';
    /** Quantos investimentos entraram na conta. */
    readonly count: number;
  } | null;
  readonly month: {
    readonly month: string;
    readonly appliedCents: number;
    readonly withdrawnCents: number;
    readonly chargesCents: number;
    readonly moves: readonly IInvestmentMove[];
  };
  readonly realized: {
    readonly profitCents: number;
    readonly chargesCents: number;
    readonly count: number;
  };
  readonly active: readonly IActiveInvestment[];
  /** As caixinhas das contas com saldo; já entram no total, por tipo e por banco. */
  readonly reserves: readonly IReserve[];
  readonly closed: readonly IClosedInvestment[];
  readonly axis: 'NOW';
}

export function getInvestments(): Promise<IInvestmentOverview> {
  return api.get('/investments');
}
