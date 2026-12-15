import { formatCents } from '@shared/lib/format';
import { loan, portfolio } from '@test/loan-fixtures';
import {
  byPersonConclusion,
  loanConclusion,
  monthlyConclusion,
  periodConclusion,
  remainingConclusion,
} from './conclusions';

const money = (cents: number): string => formatCents(cents);
const flow = {
  expectedCents: 10_000,
  expectedProfitCents: 0,
  receivedCents: 4_000,
  receivedProfitCents: 0,
  outstandingCents: 6_000,
};

describe('frases-conclusão dos empréstimos', () => {
  it('a receber: quanto falta voltar, ou que tudo voltou', () => {
    const totals = portfolio().totals;
    expect(remainingConclusion({ ...totals, remainingCents: 123456 }, money)).toBe(
      'faltam R$ 1.234,56 para voltar',
    );
    expect(remainingConclusion({ ...totals, remainingCents: 0 }, money)).toBe('tudo já voltou');
  });

  it('este mês e esta semana', () => {
    expect(periodConclusion(flow, money)).toBe('recebeu R$ 40,00 de R$ 100,00');
    expect(periodConclusion({ ...flow, receivedCents: 10_000, outstandingCents: 0 }, money)).toBe(
      'tudo recebido',
    );
    expect(
      periodConclusion({ ...flow, expectedCents: 0, receivedCents: 0, outstandingCents: 0 }, money),
    ).toBe('nada previsto');
    expect(periodConclusion({ ...flow, expectedCents: 0, outstandingCents: 0 }, money)).toBe(
      'recebeu R$ 40,00',
    );
  });

  it('mês a mês: o que ainda deve voltar até o último mês', () => {
    const months = [
      { month: '2026-11', ...flow },
      { month: '2026-12', ...flow },
      { month: '2027-01', ...flow },
    ];
    expect(monthlyConclusion(months, '2026-12', money)).toBe('até jan/27, devem voltar R$ 120,00');
    expect(
      monthlyConclusion(
        months.map((m) => ({ ...m, outstandingCents: 0 })),
        '2026-12',
        money,
      ),
    ).toBe('nada mais previsto para voltar');
    expect(monthlyConclusion([], '2026-12', money)).toBeUndefined();
  });

  it('por pessoa: quem tem a maior parte', () => {
    const person = {
      personId: 'a',
      personName: 'Ana',
      loansCount: 1,
      activeLoansCount: 1,
      lentCents: 0,
      receivedCents: 0,
      realizedProfitCents: 0,
      remainingCents: 5_000,
      overdueCents: 0,
      lossCents: 0,
    };
    expect(
      byPersonConclusion(
        [person, { ...person, personId: 'b', personName: 'Bia', remainingCents: 9_000 }],
        money,
      ),
    ).toBe('Bia tem a maior parte: R$ 90,00');
    expect(byPersonConclusion([{ ...person, remainingCents: 0 }], money)).toBeUndefined();
  });

  it('um empréstimo: em dia, atrasado, quitado ou perdido', () => {
    const base = loan();
    const with_ = (progress: Partial<typeof base.progress>) =>
      loan({ progress: { ...base.progress, ...progress } });
    expect(loanConclusion(base, money)).toBe('1 parcela atrasada: R$ 130,00');
    expect(loanConclusion(with_({ situation: 'ON_TIME' }), money)).toBe(
      'em dia: faltam R$ 1.040,00 em 8 parcelas',
    );
    expect(
      loanConclusion(
        with_({ situation: 'PAID_OFF', receivedCents: 130_000, realizedProfitCents: 30_000 }),
        money,
      ),
    ).toBe('quitado: voltou R$ 1.300,00, com R$ 300,00 de lucro');
    expect(loanConclusion(with_({ situation: 'LOST', lossCents: 74_000 }), money)).toBe(
      'dado como perdido: R$ 740,00',
    );
  });
});
