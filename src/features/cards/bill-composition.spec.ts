import { billDetail, billSummary, movement, OPEN_BILL } from '@test/open-finance-fixtures';
import { type IBillItem } from './cards-api';
import { billComposition } from './bill-composition';
import { billConclusion, compositionConclusion } from './conclusions';

const money = (cents: number) => `R$ ${(cents / 100).toFixed(2)}`;

function moved(
  id: string,
  amountCents: number,
  extra: Partial<Parameters<typeof movement>[0]> = {},
): IBillItem {
  return {
    kind: 'MOVEMENT',
    purchaseKey: null,
    movement: movement({ id, amountCents, description: id, ...extra }),
  };
}

describe('billComposition', () => {
  it('separa à vista, parcela nova, parcela antiga e assinatura prevista', () => {
    const composition = billComposition(
      billDetail({
        items: [
          moved('mercado', -10000),
          moved('tv-1', -5000, { installment: { number: 1, total: 3 } }),
          moved('sofa-4', -3000, { installment: { number: 4, total: 10 } }),
          {
            kind: 'PROJECTED',
            purchaseKey: 'none',
            description: 'sofa',
            amountCents: -2000,
            installment: { number: 5, total: 10 },
          },
          {
            kind: 'EXPECTED',
            recurrenceId: 'rec',
            description: 'streaming',
            date: '2026-12-28',
            amountCents: -4000,
          },
        ],
        purchases: [],
      }),
    );

    expect(composition.parts).toEqual([
      { key: 'ONE_OFF', cents: 10000 },
      { key: 'NEW_INSTALLMENT', cents: 5000 },
      { key: 'OLD_INSTALLMENT', cents: 5000 },
      { key: 'EXPECTED', cents: 4000 },
    ]);
    expect(composition.spentCents).toBe(24000);
    expect(compositionConclusion(composition)).toBe('42% é à vista');
  });

  it('deixa estornos fora das fatias, ignora pagamentos e soma a parte das pessoas', () => {
    const composition = billComposition(
      billDetail({
        items: [
          moved('jantar', -9000, {
            split: {
              scope: 'MOVEMENT',
              purchaseKey: null,
              shares: [
                { personId: null, amountCents: 3000 },
                { personId: 'ana', amountCents: 3000 },
                { personId: 'bia', amountCents: 3000 },
              ],
            },
          }),
          moved('estorno', 2500, {
            annotation: { ...movement().annotation, classification: 'REFUND' },
          }),
          moved('pagamento', 50000, {
            annotation: { ...movement().annotation, classification: 'CARD_BILL_PAYMENT' },
          }),
        ],
        purchases: [],
      }),
    );

    expect(composition.parts).toEqual([{ key: 'ONE_OFF', cents: 9000 }]);
    expect(composition.creditsCents).toBe(2500);
    expect(composition.peopleCents).toBe(6000);
    expect(compositionConclusion(composition)).toBe('tudo à vista');
  });

  it('põe como encargos o que o banco cobra a mais que os lançamentos', () => {
    const composition = billComposition(
      billDetail({
        bill: billSummary({ totalCents: 20000, itemsCents: 10000 }),
        items: [moved('mercado', -10000)],
        purchases: [],
      }),
    );

    expect(composition.parts.at(-1)).toEqual({ key: 'CHARGES', cents: 10000 });
    expect(compositionConclusion(composition)).toBe('metade é à vista');
  });

  it('juros, multa e IOF lançados também são encargos', () => {
    const composition = billComposition(
      billDetail({
        items: [moved('JUROS DE MORA', -500), moved('IOF de compra internacional', -300)],
        purchases: [],
      }),
    );

    expect(composition.parts).toEqual([{ key: 'CHARGES', cents: 800 }]);
    expect(compositionConclusion(composition)).toBe('tudo é encargos');
  });

  it('sem gasto, não tira conclusão', () => {
    expect(compositionConclusion(billComposition(billDetail({ items: [] })))).toBeNull();
  });
});

describe('billConclusion', () => {
  const today = '2026-12-30';

  it('diz o que importa em cada estado', () => {
    expect(billConclusion(OPEN_BILL, money, today)).toBe('fecha em 4 dias');
    expect(billConclusion(billSummary(), money, today)).toBe('paga');
    expect(
      billConclusion(billSummary({ payment: 'UNPAID', dueDate: '2027-01-02' }), money, today),
    ).toBe('vence em 3 dias');
    expect(
      billConclusion(billSummary({ payment: 'PARTIAL', paidCents: 10000 }), money, today),
    ).toBe('falta pagar R$ 200.00');
    expect(
      billConclusion(
        billSummary({ payment: 'OVERDUE', paidCents: 0, dueDate: '2026-12-26' }),
        money,
        today,
      ),
    ).toBe('atrasada há 4 dias');
    expect(billConclusion(billSummary({ state: 'FUTURE', totalCents: 15000 }), money, today)).toBe(
      'R$ 150.00 já lançado ou previsto',
    );
  });
});
