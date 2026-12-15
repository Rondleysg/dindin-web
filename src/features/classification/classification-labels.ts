import { type IClassification } from './classification-api';

export const CLASSIFICATION_LABEL: Record<IClassification, string> = {
  EXPENSE: 'gasto',
  INCOME: 'receita',
  PERSON_REPAYMENT: 'pagamento de pessoa',
  CARD_BILL_PAYMENT: 'pagamento de fatura',
  OWN_TRANSFER: 'transferência minha',
  REFUND: 'estorno',
  LOAN_DISBURSEMENT: 'empréstimo que fiz',
  LOAN_REPAYMENT: 'parcela de empréstimo',
  COLLECTION: 'dividido entre pessoas',
  UNCLASSIFIED: 'a classificar',
  IGNORED: 'ignorado',
};

/** O que dá para escolher: "a classificar" é só o estado de quem ninguém olhou. */
export const CHOOSABLE_CLASSIFICATIONS: readonly IClassification[] = [
  'EXPENSE',
  'INCOME',
  'PERSON_REPAYMENT',
  'CARD_BILL_PAYMENT',
  'OWN_TRANSFER',
  'REFUND',
  'LOAN_DISBURSEMENT',
  'LOAN_REPAYMENT',
  'COLLECTION',
  'IGNORED',
];

/** Classificações que não contam como gasto nem receita: a tela as mostra apagadas. */
export const NEUTRAL_CLASSIFICATIONS: ReadonlySet<IClassification> = new Set([
  'CARD_BILL_PAYMENT',
  'OWN_TRANSFER',
  'IGNORED',
]);

/** Os empréstimos têm sentido certo: o dinheiro sai emprestado e a parcela volta. */
export const LOAN_CLASSIFICATIONS: readonly IClassification[] = [
  'LOAN_DISBURSEMENT',
  'LOAN_REPAYMENT',
];

/** As classificações que cabem num lançamento, pelo sentido do valor. */
export function choosableFor(amountCents: number): readonly IClassification[] {
  // Só uma entrada se divide entre pessoas e empréstimos.
  const wrongWay: readonly IClassification[] =
    amountCents < 0 ? ['LOAN_REPAYMENT', 'COLLECTION'] : ['LOAN_DISBURSEMENT'];
  return CHOOSABLE_CLASSIFICATIONS.filter((value) => !wrongWay.includes(value));
}
