import { billSummary, card, OPEN_BILL } from '@test/open-finance-fixtures';
import { billStatus, remainingOf } from './bill-labels';
import { cardTotals } from './card-totals';
import { toPayConclusion } from './conclusions';

const money = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;
const TODAY = '2026-12-30';

describe('remainingOf', () => {
  it('conta o que falta da fechada e o total da aberta, nunca a futura', () => {
    expect(remainingOf(billSummary())).toBe(0);
    expect(remainingOf(billSummary({ payment: 'PARTIAL', paidCents: 10000 }))).toBe(20000);
    expect(remainingOf(billSummary({ payment: 'UNPAID', paidCents: null }))).toBe(30000);
    expect(remainingOf(OPEN_BILL)).toBe(45000);
    expect(remainingOf(billSummary({ state: 'FUTURE' }))).toBe(0);
  });
});

describe('billStatus', () => {
  it('diz quantos dias faltam e marca como aviso perto do vencimento', () => {
    const unpaid = (dueDate: string) => billSummary({ payment: 'UNPAID', paidCents: 0, dueDate });
    expect(billStatus(unpaid('2026-12-31'), TODAY)).toEqual({
      label: 'vence amanhã',
      status: 'attention',
    });
    expect(billStatus(unpaid('2027-01-20'), TODAY)).toEqual({
      label: 'vence em 21 dias',
      status: 'neutral',
    });
    expect(
      billStatus(billSummary({ payment: 'OVERDUE', paidCents: 0, dueDate: '2026-12-29' }), TODAY),
    ).toEqual({ label: 'atrasada há 1 dia', status: 'bad' });
    expect(billStatus(OPEN_BILL, TODAY)).toEqual({ label: 'fecha em 4 dias', status: 'neutral' });
    expect(billStatus(billSummary(), TODAY).status).toBe('good');
  });
});

describe('cardTotals', () => {
  it('soma o que falta, separa o atrasado e acha a próxima a vencer', () => {
    const totals = cardTotals([
      card({
        lastClosedBill: billSummary({ payment: 'UNPAID', paidCents: 0, dueDate: '2027-01-05' }),
      }),
      card({
        id: 'other',
        name: 'OUTRO',
        limitCents: null,
        usedCents: null,
        openBill: null,
        lastClosedBill: billSummary({ payment: 'OVERDUE', paidCents: 5000 }),
      }),
    ]);

    expect(totals.toPayCents).toBe(30000 + 45000 + 25000);
    expect(totals.closedCents).toBe(55000);
    expect(totals.openCents).toBe(45000);
    expect(totals.overdueCents).toBe(25000);
    expect(totals.next?.bill.dueDate).toBe('2027-01-05');
    expect(totals.limitCents).toBe(100000);
    expect(totals.withoutLimit).toBe(1);
    expect(totals.byCard.map((part) => part.cents)).toEqual([75000, 25000]);
    expect(toPayConclusion(totals, money, TODAY)).toBe('1 fatura atrasada: R$ 250.00');
  });

  it('sem atraso, a frase diz quando vence a próxima; sem nada, diz isso', () => {
    const totals = cardTotals([card()]);
    expect(toPayConclusion(totals, money, TODAY)).toBe(
      'a próxima vence 10/01: R$ 450.00 no UNICLASS BLACK',
    );
    expect(toPayConclusion(cardTotals([card({ openBill: null })]), money, TODAY)).toBe(
      'nada a pagar agora',
    );
  });
});
