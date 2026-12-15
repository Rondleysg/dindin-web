import { balance, person } from '@test/open-finance-fixtures';
import { creditLine, rankingConclusion, toReceiveConclusion } from './conclusions';

const money = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;
const ana = person({ id: 'a', name: 'Ana', balance: balance({ outstandingCents: 6_000 }) });
const bia = person({ id: 'b', name: 'Bia', balance: balance({ outstandingCents: 4_000 }) });
const caio = person({ id: 'c', name: 'Caio', balance: balance({ outstandingCents: -1_000 }) });
const davi = person({ id: 'd', name: 'Davi', balance: balance({ outstandingCents: 0 }) });

describe('conclusões de pessoas', () => {
  it('o herói conta quem deve e soma', () => {
    expect(toReceiveConclusion([ana, bia, caio], money)).toBe('2 pessoas te devem R$ 100.00');
    expect(toReceiveConclusion([ana, davi], money)).toBe('Ana te deve R$ 60.00');
    expect(toReceiveConclusion([caio, davi], money)).toBe('ninguém te deve nada');
  });

  it('o crédito aparece só quando existe', () => {
    expect(creditLine([ana, caio], money)).toBe('e você deve R$ 10.00 a 1 pessoa');
    expect(creditLine([ana, davi], money)).toBeNull();
  });

  it('o ranking diz quem deve a maior parte, com duas ou mais devendo', () => {
    expect(rankingConclusion([bia, ana, caio])).toBe('Ana deve a maior parte: 60% do que falta');
    expect(rankingConclusion([ana, davi])).toBeUndefined();
  });
});
