import { type IClassification } from './classification-api';

export const CLASSIFICATION_LABEL: Record<IClassification, string> = {
  EXPENSE: 'gasto',
  INCOME: 'receita',
  PERSON_REPAYMENT: 'devolução de alguém',
  CARD_BILL_PAYMENT: 'pagamento de fatura',
  OWN_TRANSFER: 'transferência minha',
  REFUND: 'estorno',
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
  'IGNORED',
];

/** Classificações que não contam como gasto nem receita: a tela as mostra apagadas. */
export const NEUTRAL_CLASSIFICATIONS: ReadonlySet<IClassification> = new Set([
  'CARD_BILL_PAYMENT',
  'OWN_TRANSFER',
  'IGNORED',
]);
