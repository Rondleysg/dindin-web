import { balance, person, personMonth } from '@test/open-finance-fixtures';
import { chargeConclusion, creditLine, rankingConclusion, toChargeConclusion } from './conclusions';

const money = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;
const owes = (toChargeCents: number, extra = {}) =>
  personMonth({ month: '2026-12', toChargeCents, ...extra });
const ana = person({ id: 'a', name: 'Ana', month: owes(6_000) });
const bia = person({ id: 'b', name: 'Bia', month: owes(4_000) });
const caio = person({
  id: 'c',
  name: 'Caio',
  balance: balance({ outstandingCents: -1_000 }),
  month: owes(0, { creditCents: 1_000 }),
});
const davi = person({ id: 'd', name: 'Davi', month: owes(0) });

describe('conclusões de pessoas', () => {
  it('o herói diz quanto cobrar no mês, e de quantos', () => {
    expect(toChargeConclusion([ana, bia, caio], '2026-12', money)).toBe(
      'cobrar R$ 100.00 de 2 pessoas em dezembro',
    );
    expect(toChargeConclusion([ana, davi], '2026-12', money)).toBe(
      'cobrar R$ 60.00 de Ana em dezembro',
    );
    expect(toChargeConclusion([caio, davi], '2026-12', money)).toBe('nada a cobrar em dezembro');
  });

  it('o crédito aparece só quando existe', () => {
    expect(creditLine([ana, caio], money)).toBe('e você deve R$ 10.00 a 1 pessoa');
    expect(creditLine([ana, davi], money)).toBeNull();
  });

  it('o ranking diz quem tem a maior parte do mês, com duas ou mais para cobrar', () => {
    expect(rankingConclusion([bia, ana, caio])).toBe('Ana tem a maior parte: 60% do mês');
    expect(rankingConclusion([ana, davi])).toBeUndefined();
  });

  it('o título da cobrança da pessoa', () => {
    expect(chargeConclusion(ana, money)).toBe('cobrar R$ 60.00 em dezembro');
    expect(chargeConclusion(davi, money)).toBe('nada a cobrar em dezembro');
    const late = person({ month: owes(3_000, { overdueCents: 3_000 }) });
    expect(chargeConclusion(late, money)).toBe('R$ 30.00 já venceu');
  });
});
