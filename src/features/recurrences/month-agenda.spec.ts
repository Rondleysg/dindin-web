import { occurrence, recurrence } from '@test/open-finance-fixtures';
import { agendaConclusion, expenseConclusion, incomeConclusion } from './conclusions';
import { monthAgenda } from './month-agenda';

const TODAY = '2026-12-15';
const money = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;

const gym = recurrence({
  id: 'gym',
  name: 'ACADEMIA',
  amountCents: 9990,
  occurrences: [
    occurrence({
      month: '2026-11',
      status: 'SEEN',
      date: '2026-11-06',
      expectedDate: '2026-11-06',
    }),
    occurrence({
      month: '2026-12',
      status: 'SEEN',
      amountCents: 10990,
      date: '2026-12-07',
      expectedDate: '2026-12-06',
    }),
  ],
});
const tv = recurrence({
  id: 'tv',
  name: 'STREAMING',
  amountCents: 2000,
  occurrences: [
    occurrence({ status: 'EXPECTED', late: true, expectedDate: '2026-12-11', amountCents: 2000 }),
  ],
});
const rent = recurrence({
  id: 'rent',
  name: 'ALUGUEL',
  amountCents: 100000,
  occurrences: [
    occurrence({ status: 'EXPECTED', expectedDate: '2026-12-27', amountCents: 100000 }),
  ],
});
const salary = recurrence({
  id: 'salary',
  kind: 'INCOME',
  name: 'SALARIO',
  amountCents: 500000,
  occurrences: [
    occurrence({ status: 'EXPECTED', expectedDate: '2026-12-20', amountCents: 500000 }),
  ],
});
const ended = recurrence({
  id: 'ended',
  name: 'ANTIGA',
  endMonth: '2026-10',
  occurrences: [occurrence({ month: '2026-10', status: 'SEEN', date: '2026-10-05' })],
});

describe('monthAgenda', () => {
  it('pega a ocorrência do mês, em ordem de dia, com o valor real quando já caiu', () => {
    const agenda = monthAgenda([rent, tv, salary, gym, ended], TODAY);

    expect(agenda.month).toBe('2026-12');
    expect(agenda.items.map((item) => [item.name, item.day, item.status, item.cents])).toEqual([
      ['ACADEMIA', 7, 'done', 10990],
      ['STREAMING', 11, 'late', 2000],
      ['SALARIO', 20, 'due', 500000],
      ['ALUGUEL', 27, 'due', 100000],
    ]);
    expect(agenda.expense).toEqual({
      count: 3,
      doneCount: 1,
      dueCount: 1,
      lateCount: 1,
      totalCents: 112990,
      doneCents: 10990,
      pendingCents: 102000,
    });
    expect(agenda.income.pendingCents).toBe(500000);
  });

  it('diz o que falta, o atraso primeiro', () => {
    const agenda = monthAgenda([rent, tv, salary, gym], TODAY);
    expect(agendaConclusion(agenda, money)).toBe('STREAMING atrasou, era 11/12');
    expect(expenseConclusion(agenda.expense)).toBe('1 cobrança atrasou');
    expect(incomeConclusion(agenda.income)).toBe('falta 1 receita');

    const onTime = monthAgenda([rent, salary, gym], TODAY);
    expect(agendaConclusion(onTime, money)).toBe('falta 1 conta fixa este mês, R$ 1000.00');
    expect(expenseConclusion(onTime.expense)).toBe('falta 1 de 2 cobranças');

    const onlyIncome = monthAgenda([salary, gym], TODAY);
    expect(agendaConclusion(onlyIncome, money)).toBe('falta cair 1 receita, R$ 5000.00');
    expect(expenseConclusion(onlyIncome.expense)).toBe('todas já foram cobradas');
  });

  it('com tudo caído, ou sem nada no mês', () => {
    const done = monthAgenda([gym], TODAY);
    expect(agendaConclusion(done, money)).toBe('o fixo do mês já caiu todo');
    expect(incomeConclusion(done.income)).toBe('nenhuma receita este mês');

    const empty = monthAgenda([ended], TODAY);
    expect(empty.items).toEqual([]);
    expect(agendaConclusion(empty, money)).toBeUndefined();
  });
});
