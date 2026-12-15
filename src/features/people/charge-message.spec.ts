import { balance, monthItem, person, personMonth } from '@test/open-finance-fixtures';
import { chargeMessage } from './charge-message';
import { type IPersonMonth } from './people-api';

const ana = (month: Partial<IPersonMonth>, outstandingCents = 0) =>
  person({
    name: 'Ana Souza',
    balance: balance({ outstandingCents }),
    month: personMonth({ month: '2026-12', ...month }),
  });

describe('chargeMessage', () => {
  it('quitado, crédito e mês sem nada a vencer são frases próprias', () => {
    expect(chargeMessage(ana({}))).toBe('Oi, Ana! Está tudo quitado entre a gente. Obrigado!');
    expect(chargeMessage(ana({ creditCents: 1_234 }))).toBe(
      'Oi, Ana! Está tudo certo entre a gente. Na verdade, você tem R$ 12,34 de crédito comigo.',
    );
    expect(chargeMessage(ana({}, 9_000))).toBe(
      'Oi, Ana! Não tem nada a vencer em dezembro. O seu saldo comigo está em R$ 90,00, que vence mais para frente.',
    );
  });

  it('tudo vencendo no mesmo dia: a data entra na primeira linha', () => {
    const text = chargeMessage(
      ana({
        toChargeCents: 7_000,
        dueCents: 7_000,
        items: [
          monthItem({ description: 'PIZZARIA', amountCents: 4_000, totalCents: 4_000 }),
          monthItem({
            description: 'TV',
            amountCents: 3_000,
            totalCents: 3_000,
            installment: { number: 2, total: 10 },
          }),
        ],
      }),
    );
    expect(text).toBe(
      [
        'Oi, Ana! O total de dezembro é R$ 70,00 vencendo em 10/12.',
        '',
        'Compras de dezembro:',
        '- PIZZARIA · R$ 40,00',
        '- TV (parcela 2/10) · R$ 30,00',
      ].join('\n'),
    );
  });

  it('com atraso e empréstimo: o total soma tudo, e cada um vem em bloco', () => {
    const text = chargeMessage(
      ana({
        toChargeCents: 16_000,
        dueCents: 10_000,
        overdueCents: 6_000,
        creditCents: 500,
        items: [
          monthItem({
            description: 'MERCADO',
            dueDate: '2026-11-10',
            amountCents: 1_000,
            totalCents: 3_000,
            overdue: true,
          }),
          monthItem({
            kind: 'LOAN',
            description: 'empréstimo',
            dueDate: '2026-11-05',
            amountCents: 5_000,
            totalCents: 5_000,
            installment: { number: 1, total: 3 },
            overdue: true,
          }),
          monthItem({ description: 'PIZZARIA', amountCents: 4_000, totalCents: 4_000 }),
          monthItem({
            kind: 'LOAN',
            description: 'empréstimo',
            dueDate: '2026-12-05',
            amountCents: 6_000,
            totalCents: 6_000,
            installment: { number: 2, total: 3 },
          }),
        ],
      }),
    );
    expect(text).toBe(
      [
        'Oi, Ana! O total de dezembro é R$ 160,00 (R$ 100,00 + R$ 60,00 que já venceu).',
        '',
        'Compras de dezembro:',
        '- PIZZARIA · R$ 40,00',
        '',
        'Empréstimo:',
        '- parcela 2/3 do empréstimo · R$ 60,00',
        '',
        'Já venceu:',
        '- 10/11 · MERCADO · R$ 10,00 de R$ 30,00',
        '- 05/11 · parcela 1/3 do empréstimo · R$ 50,00',
        '',
        'Do que a gente dividiu, você tem R$ 5,00 de crédito.',
      ].join('\n'),
    );
  });

  it('só atraso: a primeira linha já diz que venceu', () => {
    const text = chargeMessage(
      ana({
        toChargeCents: 2_000,
        overdueCents: 2_000,
        items: [
          monthItem({
            dueDate: '2026-11-10',
            amountCents: 2_000,
            totalCents: 2_000,
            overdue: true,
          }),
        ],
      }),
    );
    expect(text.split('\n')[0]).toBe(
      'Oi, Ana! O valor em aberto comigo é R$ 20,00, que já venceu.',
    );
  });
});
