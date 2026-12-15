import { NEUTRAL_CLASSIFICATIONS } from '@features/classification/classification-labels';
import { type ISplit } from '@features/people/people-api';
import { type IBillDetail, type IBillItem } from './cards-api';

export type IBillPart = 'ONE_OFF' | 'NEW_INSTALLMENT' | 'OLD_INSTALLMENT' | 'EXPECTED' | 'CHARGES';

/** A ordem fixa das fatias (e das cores). */
export const BILL_PARTS: readonly IBillPart[] = [
  'ONE_OFF',
  'NEW_INSTALLMENT',
  'OLD_INSTALLMENT',
  'EXPECTED',
  'CHARGES',
];

export const BILL_PART_LABEL: Record<IBillPart, string> = {
  ONE_OFF: 'à vista',
  NEW_INSTALLMENT: 'parcela nova',
  OLD_INSTALLMENT: 'parcela antiga',
  EXPECTED: 'assinatura prevista',
  CHARGES: 'encargos',
};

export interface IBillComposition {
  /** Só as fatias com valor, na ordem fixa. Valores positivos: o que se gastou. */
  readonly parts: readonly { readonly key: IBillPart; readonly cents: number }[];
  readonly spentCents: number;
  /** Estornos e créditos: ficam fora das fatias. */
  readonly creditsCents: number;
  /** A parte das pessoas nos gastos rateados (a minha fica de fora). */
  readonly peopleCents: number;
}

/** A parte dos outros num valor rateado: os pesos do rateio, aplicados a esta parcela. */
function othersShare(cents: number, split: ISplit | null): number {
  if (!split) return 0;
  const total = split.shares.reduce((sum, share) => sum + share.amountCents, 0);
  if (total <= 0) return 0;
  const others = split.shares
    .filter((share) => share.personId !== null)
    .reduce((sum, share) => sum + share.amountCents, 0);
  return Math.round((cents * others) / total);
}

/** Juros, multa e IOF que o banco lança como se fossem compras. */
const CHARGE_DESCRIPTION = /\b(IOF|JUROS|ENCARGOS?|MULTA)\b/i;

function partOf(item: IBillItem): IBillPart {
  if (item.kind === 'EXPECTED') return 'EXPECTED';
  if (item.kind === 'MOVEMENT' && CHARGE_DESCRIPTION.test(item.movement.description)) {
    return 'CHARGES';
  }
  const installment = item.kind === 'PROJECTED' ? item.installment : item.movement.installment;
  if (!installment) return 'ONE_OFF';
  return installment.number <= 1 ? 'NEW_INSTALLMENT' : 'OLD_INSTALLMENT';
}

/**
 * Do que é feita a fatura: à vista, parcela da compra nova, parcela de compra
 * antiga, assinaturas que ainda vão cobrar e encargos (juros, multa e IOF
 * lançados, mais o que o banco cobra a mais que a soma dos lançamentos). Pagamentos e transferências não entram.
 */
export function billComposition(detail: IBillDetail): IBillComposition {
  const sums = new Map<IBillPart, number>();
  const add = (part: IBillPart, cents: number) => sums.set(part, (sums.get(part) ?? 0) + cents);
  let creditsCents = 0;
  let peopleCents = 0;

  for (const item of detail.items) {
    if (
      item.kind === 'MOVEMENT' &&
      NEUTRAL_CLASSIFICATIONS.has(item.movement.annotation.classification)
    ) {
      continue;
    }
    const amount = item.kind === 'MOVEMENT' ? item.movement.amountCents : item.amountCents;
    if (amount > 0) {
      creditsCents += amount;
      continue;
    }
    const spent = -amount;
    add(partOf(item), spent);
    const split =
      item.kind === 'MOVEMENT'
        ? item.movement.split
        : item.kind === 'PROJECTED'
          ? (detail.purchases.find((purchase) => purchase.key === item.purchaseKey)?.split ?? null)
          : null;
    peopleCents += othersShare(spent, split);
  }

  const { bill } = detail;
  if (bill.source === 'BANK' && bill.totalCents > bill.itemsCents) {
    add('CHARGES', bill.totalCents - bill.itemsCents);
  }

  const parts = BILL_PARTS.flatMap((key) => {
    const cents = sums.get(key) ?? 0;
    return cents > 0 ? [{ key, cents }] : [];
  });
  return {
    parts,
    spentCents: parts.reduce((sum, part) => sum + part.cents, 0),
    creditsCents,
    peopleCents,
  };
}
