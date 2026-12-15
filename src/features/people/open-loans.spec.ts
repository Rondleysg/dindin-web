import { loan } from '@test/loan-fixtures';
import { openLoansByPerson } from './open-loans';

describe('openLoansByPerson', () => {
  it('soma o que falta dos ativos de cada pessoa e leva ao empréstimo, ou à lista com mais de um', () => {
    const one = loan({ id: 'l1', personId: 'ana' });
    const two = loan({ id: 'l2', personId: 'bia' });
    const three = loan({ id: 'l3', personId: 'bia' });
    const closed = loan({ id: 'l4', personId: 'caio', status: 'WRITTEN_OFF' });

    const result = openLoansByPerson([one, two, three, closed]);

    expect(result.get('ana')).toEqual({
      cents: one.progress.remainingCents,
      to: '/emprestimos/l1',
    });
    expect(result.get('bia')).toEqual({
      cents: two.progress.remainingCents + three.progress.remainingCents,
      to: '/emprestimos',
    });
    expect(result.has('caio')).toBe(false);
  });
});
